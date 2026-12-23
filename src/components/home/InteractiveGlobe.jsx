import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useApp } from "../../context/AppContext";
import { SEED_MACRO } from "../../data/seedMacro";
import { pct } from "../../utils/formatters";
import { FlagImg } from "../common/FlagImg";

/* Researched markets + balanced global hubs with [lat, lng] pin coordinates */
const FEATURED_COORDS = {
  AE: [24.2, 54.4],
  AU: [-25.3, 133.8],
  BR: [-14.2, -51.9],
  CA: [56.1, -106.3],
  IN: [22.4, 78.9],
  JP: [36.2, 138.3],
  NO: [60.5, 8.5],
  NZ: [-41.8, 172.8],
  PT: [39.4, -8.2],
  RU: [61.5, 95.0],
  US: [38.9, -97.0],
  ZA: [-29.0, 24.0],
};

/* Concise display names so floating pin labels stay sleek and never crowd */
const SHORT_NAME = {
  AE: "UAE",
  AU: "Australia",
  BR: "Brazil",
  CA: "Canada",
  IN: "India",
  JP: "Japan",
  NO: "Norway",
  NZ: "New Zealand",
  PT: "Portugal",
  RU: "Russia",
  US: "USA",
  ZA: "S. Africa",
};

const MARKET_CODES = Object.keys(FEATURED_COORDS);
const FEATURED_SET = new Set(MARKET_CODES);

const TEX_W = 2048;
const TEX_H = 1024;

/* Extract real macro lending rate fallback (index 2 = "lend" in SEED_MACRO) */
function getMacroLendRate(code) {
  const row = SEED_MACRO?.rows?.[code];
  if (!row) return null;
  const parts = String(row).split("|");
  const lendIdx = SEED_MACRO.fields.indexOf("lend");
  if (lendIdx < 0 || !parts[lendIdx]) return null;
  const val = parseFloat(parts[lendIdx].split("@")[0]);
  return Number.isFinite(val) ? val : null;
}

function getPinMetric(code, docs) {
  const policy = docs?.[`countries/${code}`]?.data?.policyRate?.rate;
  if (policy != null) return { value: pct(policy, 2), label: "policy rate" };
  const lend = getMacroLendRate(code);
  if (lend != null) return { value: pct(lend, 1), label: "lending rate" };
  return null;
}

/* Exact match to THREE.SphereGeometry equirectangular UV mapping */
function latLngToVec3(lat, lng, r = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

function proj(lon, lat, w, h) {
  return [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];
}

function traceCountry(ctx, polys, w, h) {
  ctx.beginPath();
  for (let i = 0; i < polys.length; i++) {
    const ring = polys[i];
    if (!ring || ring.length < 3) continue;
    const [sx, sy] = proj(ring[0][0], ring[0][1], w, h);
    ctx.moveTo(sx, sy);
    for (let j = 1; j < ring.length; j++) {
      const [px, py] = proj(ring[j][0], ring[j][1], w, h);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}

/* True spherical great-circle arc (slerp) so even long-haul routes (IN->BR/US/CA) never clip through the globe */
function createRouteCurve(startVec, endVec) {
  const a = startVec.clone().normalize();
  const b = endVec.clone().normalize();
  const angle = a.angleTo(b);
  const maxAlt = Math.min(0.055, Math.max(0.018, angle * 0.024));
  const sinAngle = Math.sin(angle);
  const pts = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let p;
    if (sinAngle < 1e-4) {
      p = a.clone().lerp(b, t).normalize();
    } else {
      const w1 = Math.sin((1 - t) * angle) / sinAngle;
      const w2 = Math.sin(t * angle) / sinAngle;
      p = new THREE.Vector3()
        .addScaledVector(a, w1)
        .addScaledVector(b, w2)
        .normalize();
    }
    const r = 1.006 + Math.sin(t * Math.PI) * maxAlt;
    pts.push(p.multiplyScalar(r));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function InteractiveGlobe({ origin, docs }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const cardRefs = useRef({});
  const [fallback, setFallback] = useState(false);
  const { loadDoc } = useApp();

  const originCode = FEATURED_COORDS[origin] ? origin : "IN";
  const originRef = useRef(originCode);
  originRef.current = originCode;
  const loadDocRef = useRef(loadDoc);
  loadDocRef.current = loadDoc;

  // Pre-load available seed dossiers once so floating cards show live rates immediately
  const requestedRef = useRef(false);
  useEffect(() => {
    if (requestedRef.current) return;
    requestedRef.current = true;
    MARKET_CODES.forEach((code) => {
      if (!docs?.[`countries/${code}`]) {
        loadDocRef.current?.(`countries/${code}`);
      }
    });
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let renderer;
    let scene;
    let camera;
    let controls;
    let globeMesh;
    let texture;
    let rafId = 0;
    let disposed = false;

    const routeMeshes = {};
    const nodeGroups = {};
    const pinVecs = {};
    MARKET_CODES.forEach((code) => {
      const [lat, lng] = FEATURED_COORDS[code];
      pinVecs[code] = latLngToVec3(lat, lng, 1.011);
    });

    let countries = [];
    let codeToIdx = {};
    let mapCanvas = null;
    let mapCtx = null;
    let baseLayer = null;
    let sizePx = 520;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      setFallback(true);
      return;
    }

    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1.18, 1.18, 1.18, -1.18, 0.1, 10);

    // Orient camera cleanly facing the user's origin country
    const initVec = pinVecs[originRef.current];
    const camPos = initVec.clone().multiplyScalar(2.6);
    camPos.y = 0.85;
    camPos.normalize().multiplyScalar(2.6);
    camera.position.copy(camPos);

    controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = 0.22 * Math.PI;
    controls.maxPolarAngle = 0.78 * Math.PI;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.28;

    mapCanvas = document.createElement("canvas");
    mapCanvas.width = TEX_W;
    mapCanvas.height = TEX_H;
    mapCtx = mapCanvas.getContext("2d");

    baseLayer = document.createElement("canvas");
    baseLayer.width = TEX_W;
    baseLayer.height = TEX_H;
    const baseCtx = baseLayer.getContext("2d");

    const drawBaseLayer = () => {
      baseCtx.fillStyle = "#f4f8f5";
      baseCtx.fillRect(0, 0, TEX_W, TEX_H);

      baseCtx.strokeStyle = "rgba(12, 74, 57, 0.075)";
      baseCtx.lineWidth = 1;
      for (let lon = -180; lon <= 180; lon += 30) {
        const [x] = proj(lon, 0, TEX_W, TEX_H);
        baseCtx.beginPath();
        baseCtx.moveTo(x, 0);
        baseCtx.lineTo(x, TEX_H);
        baseCtx.stroke();
      }
      for (let lat = -60; lat <= 60; lat += 30) {
        const [, y] = proj(0, lat, TEX_W, TEX_H);
        baseCtx.beginPath();
        baseCtx.moveTo(0, y);
        baseCtx.lineTo(TEX_W, y);
        baseCtx.stroke();
      }

      for (let i = 0; i < countries.length; i++) {
        const ct = countries[i];
        const isFeatured = FEATURED_SET.has(ct.c);
        traceCountry(baseCtx, ct.p, TEX_W, TEX_H);
        baseCtx.fillStyle = isFeatured ? "#b9d3c5" : "#e5ede8";
        baseCtx.fill();
        baseCtx.strokeStyle = isFeatured ? "rgba(12, 74, 57, 0.28)" : "rgba(12, 74, 57, 0.14)";
        baseCtx.lineWidth = 0.9;
        baseCtx.stroke();
      }
    };

    const paintOriginHighlight = () => {
      if (!mapCtx || !baseLayer || !texture) return;
      mapCtx.drawImage(baseLayer, 0, 0);
      const originIdx = codeToIdx[originRef.current];
      if (originIdx != null && countries[originIdx]) {
        const ct = countries[originIdx];
        traceCountry(mapCtx, ct.p, TEX_W, TEX_H);
        mapCtx.fillStyle = "#0c5a45";
        mapCtx.fill();
        mapCtx.strokeStyle = "#062b21";
        mapCtx.lineWidth = 1.6;
        mapCtx.stroke();
      }
      texture.needsUpdate = true;
    };

    const handleResize = () => {
      if (!wrap || !renderer) return;
      const rect = wrap.getBoundingClientRect();
      const s = Math.max(280, Math.min(rect.width || 500, 520));
      sizePx = s;
      renderer.setSize(s, s, false);
      canvas.style.width = `${s}px`;
      canvas.style.height = `${s}px`;
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(wrap);

    fetch("/maps/globe-countries.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Map fetch failed"))))
      .then((data) => {
        if (disposed) return;
        countries = data;
        codeToIdx = {};
        countries.forEach((ct, i) => {
          if (ct.c) codeToIdx[ct.c] = i;
        });

        drawBaseLayer();

        texture = new THREE.CanvasTexture(mapCanvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy?.() || 4;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;

        const sphereGeom = new THREE.SphereGeometry(1, 72, 48);
        const sphereMat = new THREE.MeshBasicMaterial({ map: texture });
        globeMesh = new THREE.Mesh(sphereGeom, sphereMat);
        scene.add(globeMesh);

        const rimGeom = new THREE.RingGeometry(0.998, 1.008, 96);
        const rimMat = new THREE.MeshBasicMaterial({
          color: 0x0c4a39,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
        });
        const rimMesh = new THREE.Mesh(rimGeom, rimMat);
        rimMesh.name = "rim";
        scene.add(rimMesh);

        // Smooth curved route ribbons from origin to every pin
        const oVec = latLngToVec3(
          FEATURED_COORDS[originRef.current][0],
          FEATURED_COORDS[originRef.current][1],
          1
        );
        MARKET_CODES.filter((c) => c !== originRef.current).forEach((code) => {
          const dVec = latLngToVec3(FEATURED_COORDS[code][0], FEATURED_COORDS[code][1], 1);
          const curve = createRouteCurve(oVec, dVec);
          const tubeGeom = new THREE.TubeGeometry(curve, 48, 0.004, 6, false);
          const tubeMat = new THREE.MeshBasicMaterial({
            color: 0x0c4a39,
            transparent: true,
            opacity: 0.55,
          });
          const mesh = new THREE.Mesh(tubeGeom, tubeMat);
          routeMeshes[code] = mesh;
          scene.add(mesh);
        });

        // Flat concentric ringed node pins (crisp white outer ring + deep emerald dot)
        const haloGeom = new THREE.CircleGeometry(0.026, 24);
        const dotGeom = new THREE.CircleGeometry(0.0165, 24);
        const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });

        MARKET_CODES.forEach((code) => {
          const isOrigin = code === originRef.current;
          const g = new THREE.Group();
          const halo = new THREE.Mesh(haloGeom, whiteMat);
          const dot = new THREE.Mesh(
            dotGeom,
            new THREE.MeshBasicMaterial({
              color: isOrigin ? 0x062b21 : 0x0c5a45,
              side: THREE.DoubleSide,
            })
          );
          dot.position.z = 0.003;
          g.add(halo);
          g.add(dot);
          const p = pinVecs[code];
          g.position.copy(p);
          g.lookAt(p.clone().multiplyScalar(2));
          g.scale.setScalar(isOrigin ? 1.38 : 1.12);
          nodeGroups[code] = g;
          scene.add(g);
        });

        paintOriginHighlight();
        handleResize();
        renderLoop();
      })
      .catch(() => {
        if (!disposed) setFallback(true);
      });

    const onPointerDown = () => {
      controls.autoRotate = false;
    };

    canvas.addEventListener("pointerdown", onPointerDown);

    const tmpView = new THREE.Vector3();
    const tmpProj = new THREE.Vector3();

    const renderLoop = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderLoop);
      controls.update();

      const rim = scene.getObjectByName("rim");
      if (rim) rim.quaternion.copy(camera.quaternion);

      renderer.render(scene, camera);

      // Update every pin's sleek floating data card directly (zero React re-renders per frame)
      for (let i = 0; i < MARKET_CODES.length; i++) {
        const code = MARKET_CODES[i];
        const el = cardRefs.current[code];
        if (!el) continue;

        const worldPt = pinVecs[code];
        tmpView.copy(worldPt).applyMatrix4(camera.matrixWorldInverse);
        // Camera sits at ~z=2.6 looking at origin; visible hemisphere has camera-space z > -2.6
        const worldNormal = worldPt.clone().normalize();
        const camDir = camera.position.clone().normalize();
        const facing = worldNormal.dot(camDir);

        const isOrigin = code === originRef.current;
        const opacity = smoothstep(isOrigin ? -0.05 : 0.08, isOrigin ? 0.2 : 0.34, facing);

        if (opacity < 0.02) {
          el.style.opacity = "0";
          continue;
        }

        tmpProj.copy(worldPt).project(camera);
        const sx = (tmpProj.x + 1) * 0.5 * sizePx;
        const sy = (1 - tmpProj.y) * 0.5 * sizePx;

        // Nudge edge pins slightly inward so labels never clip off the globe edge
        const marginX = isOrigin ? 56 : 52;
        const clampedX = Math.max(marginX, Math.min(sizePx - marginX, sx));
        if (isOrigin) {
          const clampedY = Math.max(14, Math.min(sizePx - 30, sy + 14));
          el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, 0%)`;
        } else {
          const clampedY = Math.max(30, Math.min(sizePx - 14, sy - 12));
          el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -100%)`;
        }
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = isOrigin ? "6" : String(Math.round(facing * 5) + 1);
      }
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      controls?.dispose();
      texture?.dispose();
      scene?.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer?.dispose();
    };
  }, []);

  if (fallback) {
    return (
      <div className="globe-fallback">
        <img src="/maps/world.svg" alt="World map" className="map-base" />
      </div>
    );
  }

  return (
    <div className="globe-shell">
      <div className="globe-wrap" ref={wrapRef}>
        <canvas ref={canvasRef} className="globe-canvas" aria-label="Interactive 3D world map" />
        <div className="globe-labels" aria-hidden="true">
          {MARKET_CODES.map((code) => {
            const isOrigin = code === originCode;
            const metric = getPinMetric(code, docs);
            return (
              <div
                key={code}
                ref={(el) => {
                  cardRefs.current[code] = el;
                }}
                className={`globe-pin-card${isOrigin ? " is-origin" : ""}`}
                style={{ opacity: 0 }}
              >
                <FlagImg code={code} />
                <span className="gpc-name">{SHORT_NAME[code]}</span>
                {metric && <span className="gpc-val num">{metric.value}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
