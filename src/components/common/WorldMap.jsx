import React, { useEffect, useMemo } from "react";
import { useApp } from "../../context/AppContext";
import { POPULAR } from "../../data/countries";

/* Parse main SVG path bounding box around a country's centroid (ignoring distant islands like Alaska/territories) */
function getLocalBounds(entry) {
  if (!entry?.c) return null;
  const [cx, cy] = entry.c;
  if (!entry.d) {
    return { minX: cx - 10, maxX: cx + 10, minY: cy - 10, maxY: cy + 10 };
  }
  const nums = entry.d.match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 2) {
    return { minX: cx - 10, maxX: cx + 10, minY: cy - 10, maxY: cy + 10 };
  }
  let minX = cx;
  let maxX = cx;
  let minY = cy;
  let maxY = cy;
  for (let i = 0; i < nums.length - 1; i += 2) {
    const x = parseFloat(nums[i]);
    const y = parseFloat(nums[i + 1]);
    // Ignore far-flung territories (> 95 map units from centroid) so mainland frames tightly
    if (Math.abs(x - cx) > 95 || Math.abs(y - cy) > 70) continue;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY };
}

function computeZoomViewBox(a, b, isSame) {
  const DEFAULT_VB = { x: 0, y: 0, w: 1000, h: 500 };
  if (!a?.c && !b?.c) return DEFAULT_VB;

  const ba = getLocalBounds(a || b);
  const bb = isSame ? ba : getLocalBounds(b || a);

  let minX = Math.min(ba.minX, bb.minX);
  let maxX = Math.max(ba.maxX, bb.maxX);
  let minY = Math.min(ba.minY, bb.minY);
  let maxY = Math.max(ba.maxY, bb.maxY);

  let arcPath = null;
  if (a?.c && b?.c && !isSame) {
    const [x1, y1] = a.c;
    const [x2, y2] = b.c;
    const mx = (x1 + x2) / 2;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const lift = Math.min(72, Math.max(18, dist * 0.22));
    const my = Math.min(y1, y2) - lift;
    arcPath = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
    // Include peak of quadratic curve (t = 0.5)
    const peakY = 0.25 * y1 + 0.5 * my + 0.25 * y2;
    minY = Math.min(minY, peakY);
  }

  // Tighter vertical breathing room so continents & route arc fill the hero cleanly
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const padX = Math.max(38, spanX * 0.16);
  const padY = Math.max(18, spanY * 0.16);

  const paddedMinX = minX - padX;
  const paddedMaxX = maxX + padX;
  const paddedMinY = minY - padY;
  const paddedMaxY = maxY + padY;

  // Enforce clean 2:1 aspect ratio matching the map container
  let w = paddedMaxX - paddedMinX;
  let h = paddedMaxY - paddedMinY;
  const TARGET_RATIO = 2;
  if (w / h < TARGET_RATIO) {
    w = h * TARGET_RATIO;
  } else {
    h = w / TARGET_RATIO;
  }

  // Keep a pleasant minimum regional view so neighboring countries provide context
  const MIN_W = 280;
  if (w < MIN_W) {
    w = MIN_W;
    h = MIN_W / TARGET_RATIO;
  }

  // Center squarely on the midpoint of both countries + arc (no clamping to world bottom,
  // since transparent floating continents look cleanest when centered symmetrically)
  const centerX = (paddedMinX + paddedMaxX) / 2;
  const centerY = (paddedMinY + paddedMaxY) / 2;
  const x = centerX - w / 2;
  const y = centerY - h / 2;

  return { x, y, w, h, arcPath };
}

export function WorldMap({ from, to, mode = "route" }) {
  const { shapes, loadShapes } = useApp();

  useEffect(() => {
    loadShapes();
  }, [loadShapes]);

  const sh = shapes || {};
  const isSame = from === to;

  const view = useMemo(() => {
    if (mode === "welcome") return { x: 0, y: 0, w: 1000, h: 500, arcPath: null };
    return computeZoomViewBox(sh[from], sh[to], isSame);
  }, [from, isSame, mode, sh, to]);

  if (mode === "welcome") {
    return (
      <div className="map">
        <img src="/maps/world.svg" alt="" className="map-base" />
        <svg viewBox="0 0 1000 500" aria-hidden="true">
          {POPULAR.map((c) =>
            sh[c]?.c ? (
              <circle
                key={c}
                cx={sh[c].c[0]}
                cy={sh[c].c[1]}
                r="4.5"
                className="m-pin-to"
              />
            ) : null
          )}
        </svg>
      </div>
    );
  }

  const a = sh[from];
  const b = sh[to];
  // Scale pins, rings, and strokes proportionally so zoomed regions stay razor-sharp
  const s = view.w / 1000;
  const vbStr = `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`;
  const isZoomed = view.w < 960;

  return (
    <div className={`map-zoom${isZoomed ? " is-zoomed" : ""}`}>
      <svg
        className="map-zoom-svg"
        viewBox={vbStr}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <image href="/maps/world-land.svg" x="0" y="0" width="1000" height="500" />
        {a?.d && (
          <path
            d={a.d}
            className="m-from"
            style={{ strokeWidth: Math.max(0.45, 0.9 * s) }}
          />
        )}
        {b?.d && (
          <path
            d={b.d}
            className="m-to"
            style={{ strokeWidth: Math.max(0.45, 0.9 * s) }}
          />
        )}
        {view.arcPath && (
          <path
            d={view.arcPath}
            className="m-arc"
            style={{
              strokeWidth: Math.max(0.75, 2.1 * s),
              strokeDasharray: `${Math.max(1.8, 5 * s)} ${Math.max(1.4, 4 * s)}`,
            }}
          />
        )}
        {a?.c && !isSame && (
          <circle
            cx={a.c[0]}
            cy={a.c[1]}
            r={Math.max(2.2, 5.2 * s)}
            className="m-pin-from"
            style={{ strokeWidth: Math.max(0.8, 2 * s) }}
          />
        )}
        {b?.c && (
          <>
            <circle cx={b.c[0]} cy={b.c[1]} r={Math.max(4.5, 11.5 * s)} className="m-halo" />
            <circle
              cx={b.c[0]}
              cy={b.c[1]}
              r={Math.max(2.4, 6 * s)}
              className="m-pin-to"
              style={{ strokeWidth: Math.max(0.8, 2 * s) }}
            />
          </>
        )}
      </svg>
    </div>
  );
}
