import { CMAP } from "../data/countries";
import { SEED_DOCS } from "../data/seedCountries";
import { SEED_FX, SEED_MACRO } from "../data/seedMacro";
import { CLEAN } from "../utils/sanitizers";

const PROFILE_KEY = "gie-profile-v4";
const REG_KEY = "gie-reg-v1";
const NOTIFY_KEY = "gie-notify-dismissed-v1";
const DEMAND_KEY = "gie-demand-v1";
const DONE_KEY = "gie-done-v1";

function getClaudeModule() {
  return typeof window !== "undefined" && window.claude?.use ? window.claude : null;
}

export async function initRuntime() {
  const claude = getClaudeModule();
  let sample = null;
  let db = null;
  let user = null;
  let isAdmin = false;

  if (claude) {
    try {
      [sample, db, user] = await Promise.all([
        claude.use("sample").catch(() => null),
        claude.use("db").catch(() => null),
        claude.use("user").catch(() => null),
      ]);
      isAdmin = !!(user && ((await user.isOwner()) || (await user.canEdit())));
    } catch {
      sample = null;
      db = null;
    }
  } else {
    // Standalone web app: allow #admin sandbox preview
    isAdmin = true;
  }

  return { sample, db, user, isAdmin, aiReady: sample ? "ready" : "local" };
}

export async function fetchRawDoc(path, db) {
  if (db) {
    try {
      const s = await db.doc(path).get();
      if (s?.exists) return s.data();
    } catch {
      // fall through to local seed
    }
  }
  if (path === "fx/latest") {
    return { data: SEED_FX, method: "feed", researchedAt: SEED_FX.date };
  }
  if (path === "macro/latest") {
    return SEED_MACRO;
  }
  return SEED_DOCS[path] || null;
}

export async function fetchSanitizedDoc(path, db) {
  const cached = await fetchRawDoc(path, db);
  if (!cached || !cached.data) return null;
  const [kind, code] = path.split("/");
  const cleanFn = CLEAN[kind];
  if (!cleanFn) return null;
  return {
    data: cleanFn(cached.data, code),
    meta: {
      method: cached.method || "ai-knowledge",
      researchedAt: cached.researchedAt || "",
      source: db ? "stored" : "reference",
    },
  };
}

export async function fetchCoverageData(db, existingDocs) {
  const cov = {
    loading: false,
    countries: {},
    origin: {},
    dest: {},
    status: {
      lastRun: "2026-11-30 02:15 UTC",
      fxDate: SEED_FX.date,
      note: "Reference dataset loaded locally; sandbox editor active.",
      errors: [],
    },
    demand: {},
    linkcheck: { checkedAt: "2026-11-30", dead: [] },
    history: true,
    error: false,
    demandErr: "",
  };

  if (db) {
    try {
      const [cs, os, ds] = await Promise.all(
        ["countries", "origin", "dest"].map((k) => db.collection(k).limit(300).get())
      );
      [
        ["countries", cs],
        ["origin", os],
        ["dest", ds],
      ].forEach(([k, snap]) =>
        snap.docs.forEach(
          (d) => (cov[k][d.id] = { at: d.data().researchedAt, method: d.data().method })
        )
      );
    } catch {
      cov.error = true;
    }
    return cov;
  }

  for (const [path, rec] of Object.entries({ ...SEED_DOCS, ...existingDocs })) {
    const [kind, code] = path.split("/");
    if (["countries", "origin", "dest"].includes(kind) && CMAP[code]) {
      cov[kind][code] = {
        at: rec.researchedAt || rec.meta?.researchedAt || "",
        method: rec.method || rec.meta?.method || "web-researched",
      };
    }
  }

  try {
    const localDemand = JSON.parse(localStorage.getItem(DEMAND_KEY) || "{}");
    Object.entries(localDemand).forEach(([c, t]) => {
      if (CMAP[c]) cov.demand[c] = { n: 1, last: String(t) };
    });
  } catch {
    // ignore storage errors
  }

  return cov;
}

export function loadSavedProfile() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
  } catch {
    return null;
  }
}

export function persistProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function recordDemandLocal(code) {
  if (!CMAP[code]) return;
  try {
    const cur = JSON.parse(localStorage.getItem(DEMAND_KEY) || "{}");
    cur[code] = new Date().toISOString();
    localStorage.setItem(DEMAND_KEY, JSON.stringify(cur));
  } catch {
    // ignore
  }
}

export function loadRegistrationLocal() {
  try {
    return JSON.parse(localStorage.getItem(REG_KEY) || "null");
  } catch {
    return null;
  }
}

export function saveRegistrationLocal(rec) {
  try {
    localStorage.setItem(REG_KEY, JSON.stringify(rec));
  } catch {
    // ignore
  }
}

export function deleteRegistrationLocal() {
  try {
    localStorage.removeItem(REG_KEY);
  } catch {
    // ignore
  }
}

export function isNotifyDismissedLocal() {
  try {
    return localStorage.getItem(NOTIFY_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissNotifyLocal() {
  try {
    localStorage.setItem(NOTIFY_KEY, "1");
  } catch {
    // ignore
  }
}

export function loadChecklistDone() {
  try {
    return new Set(JSON.parse(localStorage.getItem(DONE_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

export function saveChecklistDone(set) {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}
