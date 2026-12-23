import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CMAP } from "../data/countries";
import { GLOSSARY, PROFILE_DEFAULTS } from "../data/glossary";
import {
  deleteRegistrationLocal,
  dismissNotifyLocal,
  fetchCoverageData,
  fetchRawDoc,
  fetchSanitizedDoc,
  initRuntime,
  isNotifyDismissedLocal,
  loadRegistrationLocal,
  loadSavedProfile,
  persistProfile,
  recordDemandLocal,
  saveRegistrationLocal,
} from "../services/dataService";
import { A, N, S, clone } from "../utils/formatters";
import { synthesizeLocalAnswer } from "../utils/ruleEngine";

const AppContext = createContext(null);

const JOB_LABEL = {
  providers: (c) => `Agents, brokers & banks in ${CMAP[c]?.name || c}`,
  business: (c) => `Business setup rules in ${CMAP[c]?.name || c}`,
  bizout: (c) => `Rules for people in ${CMAP[c]?.name || c} owning a business abroad`,
  countries: (c) => `${CMAP[c]?.name || c}: banking, prices & markets`,
  origin: (c) => `Rules for people living in ${CMAP[c]?.name || c}`,
  dest: (c) => `Rules for foreign investors in ${CMAP[c]?.name || c}`,
};

function parseRoutePath(pathname) {
  const clean = (pathname || "/").replace(/\/+$/, "").toLowerCase() || "/";
  if (clean === "/") return { view: null, dest: null };
  if (clean === "/home") return { view: "home", dest: null };
  if (clean === "/explore") return { view: "explore", dest: null };
  if (clean.startsWith("/explore/")) {
    const code = clean.slice("/explore/".length).toUpperCase();
    if (CMAP[code]) return { view: "results", dest: code };
    return { view: "explore", dest: null };
  }
  if (clean === "/world") return { view: "world", dest: null };
  if (clean === "/profile") return { view: "profile", dest: null };
  if (clean === "/data") return { view: "data", dest: null };
  return { view: null, dest: null };
}

export function buildRoutePath(view, dest) {
  if (view === "results" && dest && CMAP[dest]) return `/explore/${dest}`;
  if (view === "explore") return "/explore";
  if (view === "world") return "/world";
  if (view === "profile") return "/profile";
  if (view === "data") return "/data";
  return "/home";
}

export function AppProvider({ children }) {
  const initialRoute =
    typeof window !== "undefined" ? parseRoutePath(window.location.pathname) : { view: null, dest: null };
  const initialAdmin =
    typeof window !== "undefined" &&
    (window.location.hash === "#admin" || initialRoute.view === "data");

  const initialProfile = (() => {
    const saved = loadSavedProfile();
    const hasSaved = Boolean(saved && saved.origin && saved.citizenship && saved.originStatus);
    const mergedProfile = hasSaved
      ? { ...clone(PROFILE_DEFAULTS), ...saved }
      : clone(PROFILE_DEFAULTS);

    if (initialRoute.dest) {
      mergedProfile.dest = initialRoute.dest;
      mergedProfile.destRes =
        mergedProfile.visa?.[initialRoute.dest] ||
        (mergedProfile.prCountries?.includes(initialRoute.dest) ? "permanent" : "none");
      mergedProfile.diaspora = mergedProfile.diasporaCountries?.includes(initialRoute.dest)
        ? "yes"
        : "no";
    }

    let startView = initialRoute.view;
    if (!startView) {
      startView = hasSaved ? "explore" : "home";
    }
    if (initialAdmin && !initialRoute.view) {
      startView = "data";
    }

    return {
      profile: mergedProfile,
      done: hasSaved,
      wizard: !hasSaved,
      view: startView,
    };
  })();

  const [runtime, setRuntime] = useState({
    sample: null,
    db: null,
    user: null,
    isAdmin: true,
    aiReady: "local",
  });
  const [adminHash, setAdminHash] = useState(initialAdmin);

  const [view, setView] = useState(initialProfile.view);
  const [tab, setTab] = useState("summary");
  const [profile, setProfile] = useState(initialProfile.profile);
  const [profileDone, setProfileDone] = useState(initialProfile.done);
  const [wizardMode, setWizardMode] = useState(initialProfile.wizard);
  const [pstep, setPstep] = useState(0);
  const [editField, setEditField] = useState(null);

  const [assetChosen, setAssetChosen] = useState(false);
  const [isBiz, setIsBiz] = useState(false);
  const [provAll, setProvAll] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);

  const [docs, setDocs] = useState({});
  const [originals, setOriginals] = useState({});
  const [jobs, setJobs] = useState({});
  const [missing, setMissing] = useState({});
  const docsRef = useRef(docs);
  docsRef.current = docs;
  const pairTriedRef = useRef({});

  const [shapes, setShapes] = useState(null);
  const shapesStartedRef = useRef(false);

  const [propState, setPropState] = useState({
    area: "all",
    type: "all",
    budget: "",
    sort: "price-asc",
    compare: [],
    cleared: false,
    highlight: null,
  });
  const [calcState, setCalcState] = useState(null);
  const [convState, setConvState] = useState(null);
  const [mktType, setMktType] = useState("all");

  const [worldState, setWorldState] = useState({
    q: "",
    sort: "gdp",
    dir: -1,
    loaded: false,
    loading: false,
    macro: null,
    cbr: {},
  });

  const [coverage, setCoverage] = useState(null);
  const [editorCountry, setEditorCountry] = useState(null);
  const [edited, setEdited] = useState(new Set());

  const [chat, setChat] = useState(null);
  const [copyText, setCopyText] = useState(null);
  const [lockOpen, setLockOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState("");
  const toastTimerRef = useRef(null);
  const [tipState, setTipState] = useState(null);

  const [reg, setReg] = useState({
    status: "checking",
    rec: null,
    uid: null,
    err: "",
    list: null,
    listErr: "",
  });
  const [notifyDismissed, setNotifyDismissed] = useState(() => isNotifyDismissedLocal());

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(""), 2400);
  }, []);

  const loadShapes = useCallback(() => {
    if (shapesStartedRef.current) return;
    shapesStartedRef.current = true;
    fetch("/maps/shapes.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then((j) => setShapes(j || {}))
      .catch(() => setShapes({}));
  }, []);

  const loadDoc = useCallback(
    async (path, dbOverride) => {
      if (docsRef.current[path]) return true;
      const db = dbOverride !== undefined ? dbOverride : runtime.db;
      const doc = await fetchSanitizedDoc(path, db);
      if (doc) {
        setDocs((prev) => ({ ...prev, [path]: doc }));
        if (path.startsWith("countries/")) {
          setOriginals((prev) => (prev[path] ? prev : { ...prev, [path]: clone(doc.data) }));
        }
        return true;
      }
      return false;
    },
    [runtime.db]
  );

  // Initialize runtime, FX, and registration state
  useEffect(() => {
    let active = true;
    (async () => {
      const rt = await initRuntime();
      if (!active) return;
      setRuntime(rt);

      // Load FX rates immediately
      await loadDoc("fx/latest", rt.db);

      // Registration status
      const localReg = loadRegistrationLocal();
      let uid = null;
      try {
        uid = rt.user?.id ? await rt.user.id() : null;
      } catch {
        uid = null;
      }
      if (!active) return;
      if (localReg?.email) {
        setReg((r) => ({ ...r, status: "done", rec: localReg, uid }));
      } else {
        setReg((r) => ({ ...r, status: "needed", uid }));
      }

      if (window.location.hash === "#admin" && rt.isAdmin) {
        setView("data");
      }
    })();

    const onHash = () => {
      const isAdm = window.location.hash === "#admin";
      setAdminHash(isAdm);
      if (isAdm) setView("data");
    };
    const onPopState = () => {
      const parsed = parseRoutePath(window.location.pathname);
      if (parsed.view === "data") setAdminHash(true);
      if (parsed.dest) {
        setProfile((prev) => {
          const next = {
            ...prev,
            dest: parsed.dest,
            destRes: prev.visa?.[parsed.dest] || (prev.prCountries?.includes(parsed.dest) ? "permanent" : "none"),
            diaspora: prev.diasporaCountries?.includes(parsed.dest) ? "yes" : "no",
          };
          return next;
        });
      }
      setView(parsed.view || "home");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onPopState);
    return () => {
      active = false;
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onPopState);
    };
  }, [loadDoc]);

  const showAdmin = adminHash && runtime.isAdmin;

  const profileComplete = Boolean(profile.origin && profile.citizenship && profile.originStatus);

  const visibleSteps = useCallback(
    (p = profile) =>
      p.originStatus === "citizen"
        ? ["live", "status", "extras"]
        : ["live", "status", "passport", "extras"],
    [profile]
  );

  const updateProfile = useCallback(
    (updater, save = true) => {
      setProfile((prev) => {
        const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
        if (save) persistProfile(next);
        return next;
      });
    },
    []
  );

  const resetProp = useCallback(() => {
    setPropState({
      area: "all",
      type: "all",
      budget: "",
      sort: "price-asc",
      compare: [],
      cleared: false,
      highlight: null,
    });
    setCalcState(null);
    setConvState(null);
  }, []);

  const ensureDoc = useCallback(
    async (kind, code, dbOverride) => {
      if (!code) return;
      const path = `${kind}/${code}`;
      if (docsRef.current[path]) return;

      setJobs((prev) => ({
        ...prev,
        [path]: { path, label: JOB_LABEL[kind](code), status: "loading" },
      }));

      const ok = await loadDoc(path, dbOverride);

      setJobs((prev) => {
        const next = { ...prev };
        delete next[path];
        return next;
      });

      if (ok) {
        setMissing((prev) => {
          if (!prev[path]) return prev;
          const next = { ...prev };
          delete next[path];
          return next;
        });
      } else {
        setMissing((prev) => ({ ...prev, [path]: true }));
        if (["countries", "dest", "origin"].includes(kind)) {
          recordDemandLocal(code);
        }
      }
    },
    [loadDoc]
  );

  const loadRoute = useCallback(
    (p = profile, opts = {}) => {
      if (!p.origin || !p.dest) return;
      ensureDoc("countries", p.dest);
      ensureDoc("dest", p.dest);
      ensureDoc("origin", p.origin);
      if (opts.biz ?? isBiz) {
        ensureDoc("business", p.dest);
        ensureDoc("bizout", p.origin);
      }
      if (opts.providers ?? assetChosen) {
        ensureDoc("providers", p.dest);
      }
      if (!docsRef.current["fx/latest"]) {
        loadDoc("fx/latest");
      }
      [p.dest, p.origin, p.citizenship, p.citizenship2]
        .filter((c) => c && CMAP[c])
        .forEach((c) => {
          if (!docsRef.current[`restrictions/${c}`] && !pairTriedRef.current[c]) {
            pairTriedRef.current[c] = 1;
            loadDoc(`restrictions/${c}`);
          }
        });
    },
    [assetChosen, ensureDoc, isBiz, loadDoc, profile]
  );

  const openCountry = useCallback(
    (code) => {
      setAssetChosen(false);
      setIsBiz(false);
      setTab("summary");
      setChat(null);
      setCopyText(null);
      setSwitchOpen(false);
      resetProp();

      let nextProfile;
      setProfile((prev) => {
        nextProfile = {
          ...prev,
          dest: code,
          destRes: prev.visa[code] || (prev.prCountries.includes(code) ? "permanent" : "none"),
          diaspora: prev.diasporaCountries.includes(code) ? "yes" : "no",
          recent: [code, ...prev.recent.filter((c) => c !== code)].slice(0, 8),
        };
        persistProfile(nextProfile);
        return nextProfile;
      });

      if (profile.origin && profile.citizenship && profile.originStatus) {
        setView("results");
        setJobs({});
        // Delay one tick or pass nextProfile directly
        setTimeout(() => loadRoute(nextProfile, { biz: false, providers: false }), 0);
        window.scrollTo(0, 0);
      } else {
        setView("profile");
        setPstep(0);
        showToast("Set up your profile first");
      }
    },
    [loadRoute, profile.citizenship, profile.origin, profile.originStatus, resetProp, showToast]
  );

  const loadWorld = useCallback(async () => {
    if (worldState.loading || worldState.loaded) return;
    setWorldState((w) => ({ ...w, loading: true }));
    const doc = await fetchRawDoc("macro/latest", runtime.db);
    let macro = null;
    if (doc && doc.rows) {
      const f = A(doc.fields);
      const rows = {};
      for (const [cc, s] of Object.entries(doc.rows)) {
        if (!CMAP[cc]) continue;
        const parts = String(s).split("|");
        const r = {};
        f.forEach((k, i) => {
          const [v, y] = (parts[i] || "").split("@");
          const n = N(v);
          if (n != null) r[k] = { v: n, y: +y || null };
        });
        rows[cc] = r;
      }
      macro = { rows, source: S(doc.source, 200), fetched: S(doc.fetched, 10) };
    }
    const cbr = {};
    // Populate CBR from loaded & seed countries
    const allCountryPaths = Object.keys(docsRef.current).filter((k) => k.startsWith("countries/"));
    allCountryPaths.forEach((k) => {
      const d = docsRef.current[k].data;
      if (d?.policyRate?.rate != null) {
        cbr[k.split("/")[1]] = {
          v: d.policyRate.rate,
          y: +String(d.policyRate.asOf || "").slice(0, 4) || null,
        };
      }
    });
    // Also fetch seed country policy rates for World overview richness
    for (const c of ["US", "GB", "IN", "AE", "SG", "PT", "JP", "DE", "NZ", "RU", "AU", "CA"]) {
      if (!cbr[c]) {
        const sd = await fetchSanitizedDoc(`countries/${c}`, runtime.db);
        if (sd?.data?.policyRate?.rate != null) {
          cbr[c] = {
            v: sd.data.policyRate.rate,
            y: +String(sd.data.policyRate.asOf || "").slice(0, 4) || null,
          };
        }
      }
    }
    setWorldState((w) => ({ ...w, loading: false, loaded: true, macro, cbr }));
  }, [runtime.db, worldState.loaded, worldState.loading]);

  const loadCoverage = useCallback(async () => {
    setCoverage((prev) => ({ ...(prev || {}), loading: true }));
    const data = await fetchCoverageData(runtime.db, docsRef.current);
    setCoverage(data);
  }, [runtime.db]);

  const askQuestion = useCallback(
    async (question, label) => {
      const q = String(question || "").trim();
      if (!q) return;
      if (runtime.sample) {
        const ctl = new AbortController();
        setChat({ open: true, q: label ? "" : q, label: label || q, a: "", loading: true, ctl });
        try {
          const { text } = await runtime.sample(q, {
            modelTier: "default",
            cache: false,
            signal: ctl.signal,
            onText: ({ text: partial }) =>
              setChat((c) => (c ? { ...c, a: partial } : c)),
          });
          setChat((c) => (c ? { ...c, a: text, loading: false } : c));
        } catch (e) {
          setChat((c) =>
            c
              ? {
                  ...c,
                  loading: false,
                  err:
                    e?.code === "cancelled"
                      ? ""
                      : "Couldn't get an answer right now — please try again.",
                }
              : c
          );
        }
        return;
      }

      // Local synthesized grounded answer
      setChat({
        open: true,
        q: label ? "" : q,
        label: label || q,
        a: "",
        loading: true,
        localMode: true,
      });
      setTimeout(() => {
        const ans = synthesizeLocalAnswer(q, profile, isBiz, docsRef.current);
        setChat((c) => (c ? { ...c, a: ans, loading: false } : c));
      }, 280);
    },
    [isBiz, profile, runtime]
  );

  const openTip = useCallback((term, rect) => {
    const def = GLOSSARY[term];
    if (!def) return;
    setTipState({
      term,
      def,
      top: window.scrollY + rect.bottom + 8,
      left: Math.max(12, Math.min(window.innerWidth - 312, rect.left - 130)),
    });
  }, []);

  const closeTip = useCallback(() => setTipState(null), []);

  const submitRegistration = useCallback(
    async (formValues) => {
      const rec = {
        name: formValues.name,
        email: formValues.email,
        livesIn: profile.origin || reg.rec?.livesIn || "",
        consent: true,
        consentVersion: "2026-11-30",
        createdAt: reg.rec?.createdAt || new Date().toISOString(),
        verified: { email: false },
      };
      const merged = { ...(reg.rec || {}), ...rec };
      saveRegistrationLocal(merged);
      setReg((r) => ({ ...r, status: "done", rec: merged, err: "" }));
      showToast(reg.rec ? "Details saved" : "Thanks — we'll email you when your countries are updated");
    },
    [profile.origin, reg.rec, showToast]
  );

  const deleteRegistration = useCallback(() => {
    deleteRegistrationLocal();
    dismissNotifyLocal();
    setNotifyDismissed(true);
    setReg((r) => ({ ...r, status: "needed", rec: null }));
    showToast("Your details were deleted");
  }, [showToast]);

  const dismissNotify = useCallback(() => {
    dismissNotifyLocal();
    setNotifyDismissed(true);
  }, []);

  const editSandboxValue = useCallback(
    (kind, payload) => {
      const ec = editorCountry;
      if (!ec) return;
      const path = `countries/${ec}`;
      const orig = originals[path];
      setDocs((prev) => {
        const entry = prev[path];
        if (!entry || !orig) return prev;
        const nextData = clone(entry.data);
        let key;
        let origVal;
        if (kind === "property") {
          const area = nextData.property.areas.find((r) => r.id === payload.id);
          const origArea = orig.property.areas.find((r) => r.id === payload.id);
          if (!area || !origArea) return prev;
          area[payload.field] = payload.val;
          origVal = origArea[payload.field];
          key = `${area.id}.${payload.field}`;
        } else if (kind === "policy") {
          nextData.policyRate.rate = payload.val;
          origVal = orig.policyRate.rate;
          key = `${ec}.policy`;
        } else {
          nextData[kind][payload.idx].rate = payload.val;
          origVal = orig[kind][payload.idx].rate;
          key = `${ec}.${kind}${payload.idx}`;
        }
        setEdited((prevEd) => {
          const nextEd = new Set(prevEd);
          if (payload.val !== origVal) nextEd.add(key);
          else nextEd.delete(key);
          return nextEd;
        });
        return { ...prev, [path]: { ...entry, data: nextData } };
      });
    },
    [editorCountry, originals]
  );

  const resetSandboxCountry = useCallback(() => {
    if (!editorCountry) return;
    const path = `countries/${editorCountry}`;
    if (!originals[path]) return;
    setDocs((prev) => ({
      ...prev,
      [path]: { ...prev[path], data: clone(originals[path]) },
    }));
    setEdited((prev) => {
      const next = new Set([...prev].filter((k) => !k.startsWith(editorCountry)));
      return next;
    });
    setCalcState(null);
    showToast("Restored");
  }, [editorCountry, originals, showToast]);

  const anyLoading = Object.values(jobs).some((j) => j.status === "loading");
  const isUncovered = (code) =>
    Boolean(missing[`countries/${code}`] && missing[`dest/${code}`]);

  const openFromHome = useCallback(
    (code) => {
      if (profile.origin && profile.citizenship && profile.originStatus) {
        openCountry(code);
        return;
      }
      setAssetChosen(false);
      setIsBiz(false);
      setTab("summary");
      setChat(null);
      setCopyText(null);
      resetProp();
      setProfile((prev) => {
        const next = {
          ...prev,
          dest: code,
          destRes: prev.visa[code] || (prev.prCountries.includes(code) ? "permanent" : "none"),
          diaspora: prev.diasporaCountries.includes(code) ? "yes" : "no",
          recent: [code, ...prev.recent.filter((c) => c !== code)].slice(0, 8),
        };
        persistProfile(next);
        return next;
      });
      setView("profile");
      setPstep(0);
      window.scrollTo(0, 0);
    },
    [openCountry, profile.citizenship, profile.origin, profile.originStatus, resetProp]
  );
  const toggleAdminSandbox = useCallback(() => {
    if (showAdmin) {
      setAdminHash(false);
      if (window.location.hash === "#admin") {
        window.history.replaceState(null, "", window.location.pathname);
      }
      if (view === "data") setView(profileComplete ? "explore" : "profile");
    } else {
      setAdminHash(true);
      setView("data");
    }
  }, [profileComplete, showAdmin, view]);

  // Ensure direct page loads or back/forward to /explore/:code load route docs once per route pair
  const autoRouteKeyRef = useRef("");
  useEffect(() => {
    if (view === "results" && profileComplete && profile.dest) {
      const key = `${profile.origin}:${profile.dest}`;
      if (autoRouteKeyRef.current !== key) {
        autoRouteKeyRef.current = key;
        loadRoute(profile);
      }
    } else if (view !== "results") {
      autoRouteKeyRef.current = "";
    }
  }, [loadRoute, profile, profileComplete, view]);

  return (
    <AppContext.Provider
      value={{
        runtime,
        showAdmin,
        toggleAdminSandbox,
        view,
        setView,
        tab,
        setTab,
        profile,
        updateProfile,
        profileDone,
        setProfileDone,
        profileComplete,
        wizardMode,
        setWizardMode,
        pstep,
        setPstep,
        visibleSteps,
        editField,
        setEditField,
        assetChosen,
        setAssetChosen,
        isBiz,
        setIsBiz,
        provAll,
        setProvAll,
        switchOpen,
        setSwitchOpen,
        docs,
        originals,
        jobs,
        missing,
        anyLoading,
        isUncovered,
        ensureDoc,
        loadDoc,
        loadRoute,
        openCountry,
        openFromHome,
        lockOpen,
        setLockOpen,
        resetProp,
        shapes,
        loadShapes,
        propState,
        setPropState,
        calcState,
        setCalcState,
        convState,
        setConvState,
        mktType,
        setMktType,
        worldState,
        setWorldState,
        loadWorld,
        coverage,
        setCoverage,
        loadCoverage,
        editorCountry,
        setEditorCountry,
        edited,
        editSandboxValue,
        resetSandboxCountry,
        chat,
        setChat,
        askQuestion,
        copyText,
        setCopyText,
        toastMsg,
        showToast,
        tipState,
        openTip,
        closeTip,
        reg,
        notifyDismissed,
        submitRegistration,
        deleteRegistration,
        dismissNotify,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
