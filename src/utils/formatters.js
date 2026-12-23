import { CMAP, DIAL, EXTRA_NAMES } from "../data/countries";
import { FREQ, OK_RANGE } from "../data/glossary";

export const clone = (o) => JSON.parse(JSON.stringify(o));

export const S = (v, max = 700) =>
  v === null || v === undefined ? "" : String(v).slice(0, max);

export const N = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export const A = (v) => (Array.isArray(v) ? v : []);

export const today = () => new Date().toISOString().slice(0, 10);

export const cname = (code) =>
  CMAP[code] ? CMAP[code].name : EXTRA_NAMES[code] || code || "—";

export function money(v, cur, dp) {
  if (v === null || v === undefined || v === "" || Number.isNaN(v)) {
    return null;
  }
  const loc = cur === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(loc, {
      style: "currency",
      currency: cur,
      maximumFractionDigits: dp ?? 0,
      minimumFractionDigits: dp ?? 0,
    }).format(v);
  } catch {
    return (
      Number(v).toLocaleString(undefined, { maximumFractionDigits: dp ?? 0 }) +
      (cur ? " " + cur : "")
    );
  }
}

export function formatMoneyText(v, cur, dp) {
  return money(v, cur, dp) ?? "Data not available";
}

export function pct(v, dp = 1) {
  if (v === null || v === undefined || !Number.isFinite(v)) return null;
  return `${Number(v).toFixed(dp)}%`;
}

export function num(v) {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

export const okv = (v, k) =>
  v != null && Number.isFinite(v) && v >= OK_RANGE[k][0] && v <= OK_RANGE[k][1]
    ? v
    : null;

export function yields(price, rent, freq, vacancy, expenses, acq) {
  const r = {
    errors: [],
    gross: null,
    net: null,
    annualRent: null,
    vacancyLoss: null,
    noi: null,
    netMsg: null,
  };
  if (price === null || Number.isNaN(price)) {
    r.errors.push("Enter a purchase price.");
  } else if (price <= 0) {
    r.errors.push("The price must be above zero to work out a yield.");
  }
  if (rent === null || Number.isNaN(rent)) {
    r.errors.push("Enter the rent.");
  } else if (rent < 0) {
    r.errors.push("Rent can't be negative.");
  }
  if (r.errors.length) return r;

  r.annualRent = rent * (FREQ[freq] || 0);
  r.gross = (r.annualRent / price) * 100;

  const miss = [];
  if (vacancy === null || Number.isNaN(vacancy)) miss.push("empty months (vacancy)");
  if (expenses === null || Number.isNaN(expenses)) miss.push("yearly running costs");
  if (acq === null || Number.isNaN(acq)) miss.push("buying costs");

  if (miss.length) {
    r.netMsg = `To see net yield, add ${miss.join(", ")} (enter 0 if none).`;
    return r;
  }
  if (vacancy < 0 || vacancy > 100) {
    r.netMsg = "Vacancy must be between 0% and 100%.";
    return r;
  }
  if (expenses < 0 || acq < 0) {
    r.netMsg = "Costs can't be negative.";
    return r;
  }
  r.vacancyLoss = (r.annualRent * vacancy) / 100;
  r.noi = r.annualRent - r.vacancyLoss - expenses;
  r.net = (r.noi / (price + acq)) * 100;
  return r;
}

export const rowYields = (x) =>
  yields(x.price, x.rent, x.rentFreq, x.vacancy, x.expenses, x.acq);

export const emailOk = (e) =>
  /^[^\s@]{1,64}@[^\s@]{1,190}\.[A-Za-z]{2,24}$/.test(e || "") && !/\.\./.test(e);

export function phoneOk(cc, n) {
  const d = String(n || "").replace(/[\s\-().]/g, "");
  if (!/^\d+$/.test(d)) return "Use digits only.";
  if (cc === "IN") {
    return /^[6-9]\d{9}$/.test(d)
      ? ""
      : "Indian mobile numbers have 10 digits and start with 6, 7, 8 or 9.";
  }
  const total = String(DIAL[cc] || "").length + d.length;
  if (d.length < 6 || total > 15) return "That number looks too short or too long.";
  return "";
}

export function hostFromUrl(u) {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
