import { CMAP, CUR, ERP } from "../data/countries";
import { ASSETS, BUCKET, PAIR_STATUS, RISK_MIX, STATUS, TYPES } from "../data/glossary";
import { cname, money, num, okv, pct, rowYields, today } from "./formatters";

export function derived(p) {
  return {
    ...p,
    isCitizen:
      !p.citizenship || p.citizenship === "unsure"
        ? "unsure"
        : p.citizenship === p.origin || p.citizenship2 === p.origin
        ? "yes"
        : "no",
  };
}

export function runRules(rules, p, asset) {
  const checked = new Set();
  for (const r of rules) {
    let ok = true;
    const unknown = [];
    for (const [f, vals] of Object.entries(r.when)) {
      if (f === "propCategory" && asset !== "property") continue;
      checked.add(f);
      const v = p[f];
      if (!v || v === "unsure") {
        unknown.push(f);
        continue;
      }
      if (!vals.includes(v)) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (unknown.length) {
      return {
        status: "Unverified",
        missing: unknown,
        checked: [...checked],
        text: "This depends on a detail you haven't confirmed yet.",
      };
    }
    return { status: r.result, missing: [], checked: [...checked], text: r.text };
  }
  return { status: "Unverified", missing: [], checked: [...checked], text: "No rule matched." };
}

export function groupFor(D, cit, p) {
  if (!cit) return null;
  if (cit === D.code) return { id: "citizen", label: `${cname(D.code)} citizen` };
  if (p.diaspora === "yes" && D.diasporaLabel) {
    return { id: "diaspora", label: D.diasporaLabel };
  }
  const g = D.groups.find((x) => x.countries.includes(cit));
  if (g) return { id: g.id, label: g.label };
  return { id: "other", label: "Other foreign citizen" };
}

export const stricter = (a, b) =>
  STATUS[a.status].r >= STATUS[b.status].r ? a.status : b.status;

export function pairFindings(p, asset, docs) {
  const get = (path) => docs[path]?.data || null;
  const out = { items: [], missing: [], checked: [] };
  const cits = [p.citizenship, p.citizenship2].filter((c) => c && c !== "unsure");
  const hit = (e) => e.assets.includes("all") || e.assets.includes(asset);

  const R = get(`restrictions/${p.dest}`);
  if (!R) out.missing.push(p.dest);
  else {
    out.checked.push(R);
    R.inbound.forEach((e) => {
      if (!hit(e)) return;
      const byCit = cits.some((c) => e.countries.includes(c));
      const byRes = p.origin && e.countries.includes(p.origin);
      if (
        (e.basis === "citizen" && byCit) ||
        (e.basis === "resident" && byRes) ||
        ((e.basis === "any" || e.basis === "entity") && (byCit || byRes))
      ) {
        out.items.push({ ...e, side: "dest", rec: R });
      }
    });
  }

  const homes = [...new Set([p.origin, ...cits].filter(Boolean))].filter((c) => c !== p.dest);
  homes.forEach((h) => {
    const H = get(`restrictions/${h}`);
    if (!H) {
      if (h === p.origin) out.missing.push(h);
      return;
    }
    out.checked.push(H);
    H.outbound.forEach((e) => {
      if (!hit(e) || !e.countries.includes(p.dest)) return;
      if (e.basis === "resident" && h !== p.origin) return;
      if (e.basis === "citizen" && !cits.includes(h)) return;
      out.items.push({ ...e, side: "origin", rec: H, from: h });
    });
  });

  out.status = out.items.reduce((m, e) => {
    const st = PAIR_STATUS[e.status];
    return STATUS[st].r > STATUS[m].r ? st : m;
  }, "Available");

  return out;
}

export function evalOrigin(p, asset, docs, isLoading) {
  const O = docs[`origin/${p.origin}`]?.data || null;
  if (!O) {
    return {
      status: "Unverified",
      pending: true,
      missing: [],
      checked: [],
      text: isLoading ? "Looking this up…" : "Not researched yet.",
    };
  }
  const q = derived(p);
  if (q.isCitizen === "unsure") {
    return {
      status: "Unverified",
      missing: ["citizenship"],
      checked: [],
      text: "Tell us your citizenship.",
    };
  }
  return runRules(O.assets[asset].rules, q, asset);
}

export function evalDest(p, asset, docs, isLoading) {
  const D = docs[`dest/${p.dest}`]?.data || null;
  if (!D) {
    return {
      status: "Unverified",
      pending: true,
      missing: [],
      checked: [],
      text: isLoading ? "Looking this up…" : "Not researched yet.",
    };
  }
  if (!p.citizenship || p.citizenship === "unsure") {
    return {
      status: "Unverified",
      missing: ["citizenship"],
      checked: [],
      text: "Your citizenship decides which rules apply.",
    };
  }
  if (p.diaspora === "unsure" && D.diasporaLabel && p.citizenship !== p.dest) {
    return {
      status: "Unverified",
      missing: ["diaspora"],
      checked: [],
      text: `Do you hold ${D.diasporaLabel}?`,
    };
  }
  let best = null;
  for (const cit of [p.citizenship, p.citizenship2].filter(Boolean)) {
    const g = groupFor(D, cit, p);
    const rules = D.assets[asset].rules[g.id] || D.assets[asset].rules.other;
    const r = { ...runRules(rules, p, asset), group: g };
    if (!best || STATUS[r.status].r < STATUS[best.status].r) best = r;
  }
  return best;
}

export function assessAll(p, docs, isLoading) {
  const out = {};
  for (const a of Object.keys(ASSETS)) {
    const o = evalOrigin(p, a, docs, isLoading);
    const d = evalDest(p, a, docs, isLoading);
    const pr = pairFindings(p, a, docs);
    out[a] = {
      origin: o,
      dest: d,
      pair: pr,
      overall: stricter({ status: stricter(o, d) }, { status: pr.status }),
    };
  }
  return out;
}

export function bizAssess(p, docs, isLoading) {
  const B = docs[`business/${p.dest}`]?.data || null;
  const BO = docs[`bizout/${p.origin}`]?.data || null;
  let dest = {
    status: "Unverified",
    pending: !B,
    missing: [],
    text: isLoading ? "Looking this up…" : "Not researched yet.",
  };
  if (B) {
    let best = null;
    for (const cit of [p.citizenship, p.citizenship2].filter(Boolean)) {
      const g = groupFor(B, cit, p);
      const r = { ...runRules(B.rules[g.id] || B.rules.other, p, "business"), group: g };
      if (!best || STATUS[r.status].r < STATUS[best.status].r) best = r;
    }
    dest = best || dest;
  }
  const origin = BO
    ? runRules(BO.rules, derived(p), "business")
    : {
        status: "Unverified",
        pending: true,
        missing: [],
        text: isLoading ? "Looking this up…" : "Not researched yet.",
      };
  const pair = pairFindings(p, "business", docs);
  return {
    dest,
    origin,
    pair,
    overall: stricter({ status: stricter(origin, dest) }, { status: pair.status }),
  };
}

export function borrowGroup(p) {
  if (p.citizenship === p.dest || p.citizenship2 === p.dest) return ["citizens", "As a citizen"];
  if (p.destRes === "permanent" || p.destRes === "temporary") {
    return ["residents", "As a foreign resident"];
  }
  return ["nonResidents", "Living abroad as a foreigner"];
}

export function getHomeCurrency(p, docs) {
  if (p.homeCur !== "AUTO") return p.homeCur;
  return (
    docs[`origin/${p.origin}`]?.data?.currency ||
    docs[`countries/${p.origin}`]?.data?.currency?.code ||
    CUR[p.origin] ||
    ""
  );
}

export function getDestCurrency(p, docs) {
  return (
    docs[`countries/${p.dest}`]?.data?.currency?.code ||
    docs[`dest/${p.dest}`]?.data?.currency ||
    CUR[p.dest] ||
    ""
  );
}

export function fxRate(from, to, p, docs) {
  if (!from || !to) return null;
  if (from === to) return 1;
  const fx = docs["fx/latest"]?.data;
  if (fx && fx.rates[from] && fx.rates[to]) return fx.rates[to] / fx.rates[from];
  const c = docs[`countries/${p.dest}`]?.data;
  if (c && c.usdRate) {
    if (from === "USD" && to === c.currency.code) return c.usdRate;
    if (to === "USD" && from === c.currency.code) return 1 / c.usdRate;
  }
  return null;
}

export function isOutdated(meta, asOf) {
  if (!meta) return false;
  if (meta.method !== "web-researched") return true;
  const t = Date.parse(String(asOf || "").length === 7 ? `${asOf}-01` : asOf);
  return Number.isFinite(t) && Date.now() - t > 183 * 864e5;
}

export function topOptions(p, docs, isLoading) {
  const C = docs[`countries/${p.dest}`]?.data;
  if (!C) return { list: [], blocked: 0, unconfirmed: [], noYieldAreas: 0 };
  const AS = assessAll(p, docs, isLoading);
  const cur = C.currency.code;
  const c = [];

  C.property.areas.forEach((x) => {
    const y = rowYields(x);
    const v = y.net ?? y.gross;
    if (v != null && Number.isFinite(v)) {
      const typeWord = TYPES[x.type].toLowerCase();
      const article = /^[aeiou]/.test(typeWord) ? "an" : "a";
      c.push({
        kind: "property",
        asset: "property",
        tab: "property",
        id: x.id,
        title: `Rent out ${
          x.type === "commercial" ? "a commercial unit" : `${article} ${typeWord}`
        } in ${x.area}`,
        sub: x.city,
        metric: v,
        mlabel: y.net != null ? "estimated net rental yield" : "gross rental yield",
        detail: `${money(x.price, cur) ?? "—"} to buy · ${money(x.rent, cur) ?? "—"} rent per ${
          x.rentFreq === "weekly" ? "week" : "month"
        }`,
      });
    }
  });

  C.depositRates.forEach((x) => {
    if (x.rate != null) {
      c.push({
        kind: "deposit",
        asset: "deposits",
        tab: "markets",
        title: x.label || "Bank deposit",
        sub: x.term,
        metric: x.rate,
        mlabel: "interest per year",
        detail: "Bank deposit — your money stays safe and earns fixed interest",
      });
    }
  });

  C.market.instruments.forEach((x) => {
    if (x.type === "Bond" && x.bondYield != null) {
      c.push({
        kind: "bond",
        asset: "listed",
        tab: "markets",
        iid: x.id,
        title: x.name || "Government bond",
        sub: "Government bond",
        metric: x.bondYield,
        mlabel: "yield per year if held to the end",
        detail: "Lending to the government — usually the safest local investment",
      });
    } else if (x.type === "ETF" && (x.tr5 ?? x.divYield) != null) {
      c.push({
        kind: "etf",
        asset: "listed",
        tab: "markets",
        iid: x.id,
        title: x.name,
        sub: "Index fund (ETF)",
        metric: x.tr5 ?? x.divYield,
        mlabel: x.tr5 != null ? "average yearly return, past 5 years" : "dividend yield",
        detail: "One purchase spreads your money across many companies",
      });
    } else if (x.type === "REIT" && x.divYield != null) {
      c.push({
        kind: "reit",
        asset: "listed",
        tab: "markets",
        iid: x.id,
        title: x.name,
        sub: "Property fund (REIT)",
        metric: x.divYield,
        mlabel: "dividend yield",
        detail: "Earn rent from property through the stock market, with a small amount",
      });
    } else if (x.type === "Stock" && x.divYield != null) {
      c.push({
        kind: "stock",
        asset: "listed",
        tab: "markets",
        iid: x.id,
        title: x.name,
        sub: "Company shares",
        metric: x.divYield,
        mlabel: "dividend yield",
        detail: "A single company — higher risk, prices go up and down",
      });
    }
  });

  for (let i = c.length - 1; i >= 0; i--) {
    if (okv(c[i].metric, "ret") == null) c.splice(i, 1);
  }

  const unconfirmed = C.market.instruments
    .filter((x) => x.name && !c.some((o) => o.iid === x.id))
    .map((x) => x.name);
  const noYieldAreas = C.property.areas.filter((x) => !c.some((o) => o.id === x.id)).length;
  const cap = { property: 2, deposit: 1, bond: 1, etf: 1, reit: 1, stock: 1 };
  const used = {};
  const AScom = assessAll({ ...p, propCategory: "commercial" }, docs, isLoading);
  const ASres = assessAll({ ...p, propCategory: "residential" }, docs, isLoading);

  c.forEach((o) => {
    o.status =
      o.kind === "property"
        ? (C.property.areas.find((x) => x.id === o.id).type === "commercial" ? AScom : ASres)
            .property.overall
        : AS[o.asset].overall;
  });

  const blocked = c.filter((o) => o.status === "Restricted").length;
  const ranked = c
    .filter((o) => o.status !== "Restricted")
    .sort((a, b) => STATUS[a.status].r - STATUS[b.status].r || b.metric - a.metric);

  const list = [];
  for (const o of ranked) {
    used[o.kind] = used[o.kind] || 0;
    if (used[o.kind] >= cap[o.kind]) continue;
    used[o.kind]++;
    list.push(o);
    if (list.length === 5) break;
  }
  return { list, blocked, unconfirmed, noYieldAreas };
}

export function riskFree(C) {
  const bond = C.market.instruments.find(
    (i) => i.type === "Bond" && okv(i.bondYield, "rate") != null
  );
  if (bond) return { v: bond.bondYield, src: "10-year government bond yield" };
  if (okv(C.policyRate.rate, "rate") != null) {
    return { v: C.policyRate.rate, src: "central bank rate" };
  }
  const dep = C.depositRates.find((d) => okv(d.rate, "rate") != null);
  if (dep) return { v: dep.rate, src: "deposit rate" };
  return null;
}

export function equityProjection(C) {
  const rf = riskFree(C);
  const erp = ERP[C.code];
  if (!rf || erp == null) return null;
  return { v: +(rf.v + erp).toFixed(2), rf, erp, highRisk: erp >= 12 };
}

export function planPicks(C) {
  const best = (arr, f) =>
    arr.filter((x) => okv(x[f], "rate") != null).sort((a, b) => b[f] - a[f])[0];
  const etfs = C.market.instruments.filter((i) => i.type === "ETF");
  const etf =
    etfs.find((i) => okv(i.tr5, "ret") != null) ||
    etfs.find((i) => okv(i.divYield, "rate") != null) ||
    etfs[0];
  const dep = best(C.depositRates, "rate");
  const bond = C.market.instruments.find(
    (i) => i.type === "Bond" && okv(i.bondYield, "rate") != null
  );
  const reit = C.market.instruments.find(
    (i) => i.type === "REIT" && okv(i.divYield, "rate") != null
  );
  const EQ = equityProjection(C);
  const eqLabel = EQ
    ? `projection: ${EQ.rf.src} ${pct(EQ.rf.v, 2)} + equity risk premium ${pct(EQ.erp, 2)}`
    : "";
  return {
    deposit: dep && {
      label: dep.label,
      ret: dep.rate,
      income: dep.rate,
      retLabel: "interest rate today",
    },
    bond: bond && {
      label: bond.name,
      ret: bond.bondYield,
      income: bond.bondYield,
      retLabel: "yield today",
    },
    etf: (etf || EQ) && {
      label: etf ? etf.name : "Broad market index fund",
      ret: EQ ? EQ.v : null,
      income: etf ? okv(etf.divYield, "rate") : null,
      retLabel: eqLabel,
      past: etf ? okv(etf.tr5, "ret") : null,
      highRisk: EQ && EQ.highRisk,
    },
    reit: (reit || EQ) && {
      label: reit ? reit.name : "Listed property fund",
      ret: EQ ? EQ.v : null,
      income: reit ? reit.divYield : null,
      retLabel: eqLabel,
      highRisk: EQ && EQ.highRisk,
    },
  };
}

export function planRows(C, AS, riskKey, amt, local) {
  const pick = planPicks(C);
  const mix = RISK_MIX[riskKey].mix;
  const rows = [];
  const dropped = [];
  for (const [k, w] of Object.entries(mix)) {
    const st = AS[BUCKET[k].asset].overall;
    if (!pick[k]) {
      dropped.push(`${BUCKET[k].name} (data not available)`);
      continue;
    }
    if (st === "Restricted") {
      dropped.push(`${BUCKET[k].name} (not allowed for you)`);
      continue;
    }
    rows.push({ k, w, status: st, ...pick[k] });
  }
  const tot = rows.reduce((s, x) => s + x.w, 0) || 1;
  rows.forEach((x) => {
    x.pct = Math.round((x.w / tot) * 100);
    x.local = local != null ? (local * x.pct) / 100 : null;
    x.home = (amt * x.pct) / 100;
    x.retUsed = x.ret;
    x.incomeHome = x.income != null ? (x.home * x.income) / 100 : null;
    x.gainHome = x.retUsed != null ? (x.home * x.retUsed) / 100 : null;
  });
  const known = rows.filter((x) => x.retUsed != null);
  const knownAmt = known.reduce((s, x) => s + x.home, 0);
  const missingPct = rows.filter((x) => x.retUsed == null).reduce((s, x) => s + x.pct, 0);
  const estRet =
    knownAmt > 0
      ? known.reduce((s, x) => s + x.home * x.retUsed, 0) / knownAmt
      : null;
  const income = rows.reduce((s, x) => s + (x.incomeHome || 0), 0);
  const incomeMissing = rows.filter((x) => x.income == null).reduce((s, x) => s + x.pct, 0);
  const gain = rows.reduce((s, x) => s + (x.gainHome || 0), 0);
  const value5 =
    estRet != null && !missingPct ? amt * Math.pow(1 + estRet / 100, 5) : null;
  return { rows, dropped, estRet, missingPct, income, incomeMissing, gain, value5 };
}

export function planData(p, docs, isLoading) {
  const C = docs[`countries/${p.dest}`]?.data;
  if (!C) return null;
  const AS = assessAll(p, docs, isLoading);
  const dc = C.currency.code;
  const hc = getHomeCurrency(p, docs) || dc;
  const amt = num(p.budget);
  if (amt === null || Number.isNaN(amt) || amt <= 0) return { C, dc, hc, amt: null };
  const r = fxRate(hc, dc, p, docs);
  const local = r ? amt * r : hc === dc ? amt : null;
  const P = planRows(C, AS, p.risk || "balanced", amt, local);
  const compare = Object.keys(RISK_MIX).map((k) => ({
    k,
    ...planRows(C, AS, k, amt, local),
  }));
  const propSt = assessAll({ ...p, propCategory: "residential" }, docs, isLoading).property.overall;
  const comSt = assessAll({ ...p, propCategory: "commercial" }, docs, isLoading).property.overall;
  const areas = C.property.areas
    .filter((x) => x.price)
    .map((x) => ({
      ...x,
      acqKnown: x.acq != null,
      total: x.price + (x.acq != null ? x.acq : 0),
      y: rowYields(x),
      st: x.type === "commercial" ? comSt : propSt,
    }));
  const yv = (x) => x.y.net ?? x.y.gross;
  const affordable =
    local != null
      ? areas
          .filter((x) => x.total <= local && x.st !== "Restricted")
          .sort(
            (a, b) =>
              (yv(a) == null) - (yv(b) == null) ||
              (yv(b) != null ? yv(b) - yv(a) : a.total - b.total)
          )
      : [];
  const cheapest = areas
    .filter((x) => x.st !== "Restricted")
    .sort((a, b) => a.total - b.total)[0];
  return { C, dc, hc, amt, local, rate: r, ...P, compare, affordable, cheapest, propSt };
}

export function bottomLine(p, docs, isLoading) {
  const a = p.asset;
  const AS = assessAll(p, docs, isLoading);
  const cur = AS[a];
  const C = docs[`countries/${p.dest}`]?.data;
  const O = docs[`origin/${p.origin}`]?.data;
  const D = docs[`dest/${p.dest}`]?.data;
  if (!C || !O || !D || cur.overall === "Unverified") return null;

  const dc = C.currency.code;
  const hc = getHomeCurrency(p, docs) || dc;
  const amt = num(p.budget);
  const hasAmt = amt != null && !Number.isNaN(amt) && amt > 0;
  const r = fxRate(hc, dc, p, docs);
  const local = hasAmt ? (r ? amt * r : hc === dc ? amt : null) : null;
  const toHome = (v) => (r ? v / r : null);
  const pts = [];

  const verdict = {
    Available: "You can go ahead.",
    Conditional: "You can go ahead, as long as you meet the conditions below.",
    "Approval required": "Possible, but only after you get an approval or register first.",
    Restricted: "Not open to you with your current profile.",
  }[cur.overall];

  pts.push([
    "Can you?",
    `${verdict}${
      cur.overall !== "Available"
        ? " " + (STATUS[cur.dest.status].r >= STATUS[cur.origin.status].r ? cur.dest : cur.origin).text
        : ""
    }`,
  ]);

  if (cur.overall === "Restricted") {
    const alt = Object.keys(ASSETS).filter((x) => x !== a && AS[x].overall !== "Restricted");
    pts.push([
      "Instead",
      alt.length
        ? `Look at ${alt.map((x) => ASSETS[x].name.toLowerCase()).join(" or ")} in ${C.name}, which ${
            alt.length > 1 ? "are" : "is"
          } open to you, or try another country.`
        : "Nothing here is open to you right now — try another country, or check whether getting residence would change the answer.",
    ]);
    return { pts, status: cur.overall };
  }

  if (a === "property") {
    const d = hasAmt ? planData(p, docs, isLoading) : null;
    const f = d?.affordable?.[0];
    if (f) {
      const y = f.y.net ?? f.y.gross;
      pts.push([
        "Best fit for your amount",
        `A ${TYPES[f.type].toLowerCase()} in ${f.area}, ${f.city} — about ${money(f.total, dc)} ${
          f.acqKnown ? "including buying costs" : "before buying costs (not confirmed)"
        }, ${
          y != null
            ? `earning roughly ${pct(y, 1)} a year ${f.y.net != null ? "net" : "gross"}${
                toHome(1) != null ? ` (≈ ${money(toHome((f.total * y) / 100), hc)})` : ""
              }`
            : "with rent not yet confirmed"
        }.`,
      ]);
    } else if (d?.cheapest && local != null) {
      pts.push([
        "Your amount",
        `Covers about ${Math.round((local / d.cheapest.total) * 100)}% of the cheapest sample home (${money(
          d.cheapest.total,
          dc
        )}${d.cheapest.acqKnown ? "" : " before buying costs"}). You'd need a home loan${
          C.loans.downPayment ? ` (typical deposit: ${C.loans.downPayment})` : ""
        }, or start with a property fund (REIT) instead.`,
      ]);
    } else {
      const best = C.property.areas
        .map((x) => ({ x, y: rowYields(x) }))
        .filter((o) => o.y.gross != null)
        .sort((A, B) => (B.y.net ?? B.y.gross) - (A.y.net ?? A.y.gross))[0];
      if (best) {
        pts.push([
          "Where returns look best",
          `${best.x.area}, ${best.x.city} — about ${pct(
            best.y.net ?? best.y.gross,
            1
          )} a year from rent. Add your amount in "Plan with your amount" for a personal fit.`,
        ]);
      }
    }
  } else if (a === "listed") {
    const etf = C.market.instruments.find((i) => i.type === "ETF");
    const bond = C.market.instruments.find((i) => i.type === "Bond" && i.bondYield != null);
    const start = etf
      ? `a broad index fund such as ${etf.name}${
          etf.tr5 != null ? ` (about ${pct(etf.tr5, 1)} a year over the past 5 years — not guaranteed)` : ""
        }`
      : "a broad index fund";
    pts.push([
      "Simplest way to start",
      `${start}${
        bond ? `, with some money in the ${bond.name} (${pct(bond.bondYield, 2)} a year) if you want it steadier` : ""
      }.`,
    ]);
    if (hasAmt && etf?.divYield != null) {
      pts.push([
        "On your amount",
        `${money(amt, hc)} in the index fund would pay roughly ${money(
          (amt * etf.divYield) / 100,
          hc
        )} a year in dividends, plus any growth in price.`,
      ]);
    }
  } else {
    const dep = C.depositRates.filter((x) => x.rate != null).sort((A, B) => B.rate - A.rate)[0];
    if (dep) {
      pts.push([
        "Best savings rate",
        `${dep.label} at about ${pct(dep.rate, 2)} a year${
          C.economy.inflation != null
            ? ` (inflation is ${pct(C.economy.inflation, 1)}, so the real gain is ${pct(
                dep.rate - C.economy.inflation,
                1
              )})`
            : ""
        }.`,
      ]);
    }
    if (dep && hasAmt) {
      pts.push([
        "On your amount",
        `${money(amt, hc)} would earn roughly ${money((amt * dep.rate) / 100, hc)} a year in interest, before tax.`,
      ]);
    }
  }

  if (O.assets[a].remittance) {
    pts.push([`Sending money from ${cname(p.origin)}`, O.assets[a].remittance]);
  }
  const tax = [
    D.assets[a].taxes && `In ${cname(p.dest)}: ${D.assets[a].taxes}`,
    O.assets[a].taxes && `In ${cname(p.origin)}: ${O.assets[a].taxes}`,
  ].filter(Boolean);
  if (tax.length) {
    pts.push(["Taxes to plan for", tax.join("\n")]);
  }
  const n = D.assets[a].steps.length;
  if (n) {
    pts.push([
      "Getting started",
      `${n} steps — see the checklist below. ${
        a === "property"
          ? "Allow a few months from first contact to completed purchase."
          : "Most people can be set up within a few weeks."
      }`,
    ]);
  }
  return { pts, status: cur.overall };
}

export function plainSummary(p, isBiz, docs, isLoading) {
  if (isBiz) {
    const B = docs[`business/${p.dest}`]?.data;
    const BA = bizAssess(p, docs, isLoading);
    const L = [
      `Global Investment Explorer — business summary (${today()})`,
      `Me: citizen of ${cname(p.citizenship)}, living in ${cname(p.origin)}.`,
      `Looking at: starting a business in ${cname(p.dest)} — ${STATUS[BA.overall].plain}.`,
      "",
    ];
    if (B) {
      L.push(B.summary, "", "Company types:");
      B.entities.forEach((e) =>
        L.push(
          `- ${e.name}${e.localName ? ` (${e.localName})` : ""}: ${e.foreignOwnership}; min capital ${
            e.minCapital === 0
              ? "none"
              : e.minCapital != null
              ? money(e.minCapital, B.currency || "USD")
              : "varies"
          }; setup ${e.setupTime}`
        )
      );
      L.push("", `Corporate tax: ${B.taxes.corporateTax}`);
      if (B.verify.length) {
        L.push("", "Questions for an adviser:");
        B.verify.forEach((v) => L.push(`- ${v}`));
      }
    }
    L.push("", "Researched automatically; not legal, tax or financial advice.");
    return L.join("\n");
  }

  const b = bottomLine(p, docs, isLoading);
  const lines = [
    `Global Investment Explorer — summary (${today()})`,
    `Me: citizen of ${cname(p.citizenship)}${
      p.citizenship2 ? ` and ${cname(p.citizenship2)}` : ""
    }, living in ${cname(p.origin)}${
      p.budget ? `, planning to invest ${money(num(p.budget), getHomeCurrency(p, docs) || "USD")}` : ""
    }.`,
    `Looking at: ${ASSETS[p.asset].name} in ${cname(p.dest)}.`,
    "",
  ];
  if (b) {
    b.pts.forEach(([k, v]) => lines.push(`• ${k}: ${v.replace(/\n/g, " | ")}`));
  }
  const G = docs[`dest/${p.dest}`]?.data?.assets[p.asset];
  if (G?.verify?.length) {
    lines.push("", "Questions to check with an adviser:");
    G.verify.forEach((v) => lines.push(`- ${v}`));
  }
  lines.push("", "Researched automatically; not legal, tax or financial advice.");
  return lines.join("\n");
}

export function rulesAbout(code, docs) {
  const pairSort = (a, b) =>
    STATUS[PAIR_STATUS[b.status]].r - STATUS[PAIR_STATUS[a.status]].r ||
    (b.verified ? 1 : 0) - (a.verified ? 1 : 0);
  const out = [];
  Object.keys(docs)
    .filter((k) => k.startsWith("restrictions/"))
    .forEach((k) => {
      const R = docs[k].data;
      if (!R || R.code === code) return;
      R.inbound.forEach((e) => {
        if (e.countries.includes(code)) out.push({ ...e, from: R.code, dir: "in" });
      });
      R.outbound.forEach((e) => {
        if (e.countries.includes(code)) out.push({ ...e, from: R.code, dir: "out" });
      });
    });
  return out.sort(pairSort);
}

/* Local grounded Q&A generator when running outside Claude artifact runtime */
export function synthesizeLocalAnswer(question, p, isBiz, docs) {
  const q = String(question || "").toLowerCase();
  const C = docs[`countries/${p.dest}`]?.data;
  const O = docs[`origin/${p.origin}`]?.data;
  const D = docs[`dest/${p.dest}`]?.data;
  const B = docs[`business/${p.dest}`]?.data;
  const BO = docs[`bizout/${p.origin}`]?.data;
  const destName = cname(p.dest);
  const origName = cname(p.origin);

  if (isBiz && B) {
    if (q.includes("type") || q.includes("suit") || q.includes("structure")) {
      const e = B.entities[0];
      return `For your profile in **${destName}**, **${e?.name || "a private limited company"}** is typically the most practical starting structure (${e?.foreignOwnership || "check ownership limits"}). Minimum capital: ${e?.minCapital === 0 ? "none required" : e?.minCapital != null ? money(e.minCapital, B.currency || "USD") : "varies"}; setup takes roughly ${e?.setupTime || "2–4 weeks"}.\n\n- Next step: Confirm local director and registered-address requirements with a licensed corporate secretary or the official registry.`;
    }
    if (q.includes("director") || q.includes("partner")) {
      const lines = B.entities.slice(0, 3).map((e) => `- **${e.name}**: ${e.localDirector || e.foreignOwnership}`);
      return `Requirements in **${destName}** depend on the legal form:\n${lines.join("\n")}\n\n- Next step: Check the official company registry rules for your exact business activity before signing a nominee or sponsor agreement.`;
    }
    if (q.includes("visa") || q.includes("live") || q.includes("run")) {
      const v = B.founderVisas[0];
      return v
        ? `Founders commonly use the **${v.name}**${v.minInvestment ? ` (typical investment around ${money(v.minInvestment, B.currency || "USD")})` : ""}. ${v.note}\n\n- Next step: Verify current immigration eligibility criteria on ${destName}'s official immigration portal.`
        : `No dedicated founder visa is listed in our summary for ${destName}. Check whether a standard work/entrepreneur permit is required before managing operations locally.`;
    }
    if (q.includes("tax")) {
      return `Key business taxes in **${destName}**:\n- **Corporate tax**: ${B.taxes.corporateTax || "varies by profit tier"}\n- **VAT / GST**: ${B.taxes.vat || "check registration threshold"}\n- **Dividends abroad**: ${B.taxes.dividendWithholding || "check double-tax treaty"}\n${BO?.taxes ? `- **In ${origName}**: ${BO.taxes}` : ""}\n\n- Next step: Review any Double Taxation Agreement between ${origName} and ${destName} with a cross-border tax adviser.`;
    }
    return `Based on stored research for starting a business in **${destName}**: ${B.summary}\n\n- **Key requirements**: ${B.requirements.registeredAddress || ""} ${B.requirements.bankAccount || ""}\n- **Next step**: Check the official registry and verify whether your sector appears on any restricted list before paying setup fees.`;
  }

  const a = p.asset;
  const oa = O?.assets?.[a];
  const da = D?.assets?.[a];
  if (q.includes("tax") || q.includes("withholding")) {
    return `Here is what our stored research shows for **${ASSETS[a].name.toLowerCase()}** in **${destName}** (living in **${origName}**):\n- **In ${destName}**: ${da?.taxes || C?.tax?.dividendWithholding || "Check local withholding and capital gains rules."}\n- **In ${origName}**: ${oa?.taxes || "Check foreign-income reporting and tax credit rules in your home country."}\n\n- Next step: Ask a cross-border accountant whether a Double Taxation Agreement reduces withholding tax on your income.`;
  }
  if (q.includes("send") || q.includes("money") || q.includes("remit") || q.includes("cheap") || q.includes("transfer")) {
    return `Moving funds from **${origName}** to **${destName}**:\n- **Outbound (${origName})**: ${oa?.remittance || "Use an authorised bank or regulated FX transfer provider and keep transfer receipts."}\n- **Inbound (${destName})**: ${da?.remittance || "Banks typically require source-of-funds proof for anti-money-laundering checks."}\n- **Bringing money back**: ${da?.repatriation || "Check exit tax clearance and FX conversion rules."}\n\n- Next step: Compare total spread + wire fees across your bank and a licensed FX specialist before converting large sums.`;
  }
  if (q.includes("document") || q.includes("need") || q.includes("paper")) {
    return `Typical documents required for **${ASSETS[a].name.toLowerCase()}** in **${destName}**:\n- **For ${destName}**: ${da?.documents || "Passport, proof of address, tax ID, and verified source of funds."}\n- **For ${origName}**: ${oa?.documents || "Tax residency confirmation and outbound remittance declarations."}\n\n- Next step: Confirm whether documents need certified translation or an apostille before travelling or opening accounts.`;
  }
  if (q.includes("wrong") || q.includes("risk") || q.includes("mistake")) {
    const ver = (da?.verify || []).slice(0, 3).map((v) => `- ${v}`).join("\n");
    return `Common pitfalls for **${ASSETS[a].name.toLowerCase()}** in **${destName}** include currency swings, unconfirmed tax reporting in ${origName}, and assuming general rules override bilateral restrictions.\n${ver ? `\nKey checks before committing:\n${ver}` : ""}\n\n- Next step: Verify the firm's licence on the regulator register and have an independent local lawyer review contracts first.`;
  }
  return `Based on stored research for **${ASSETS[a].name.toLowerCase()}** in **${destName}** (from **${origName}**):\n- **Accounts**: ${da?.accounts || oa?.accounts || "Check eligibility for non-resident accounts."}\n- **Remittance**: ${oa?.remittance || da?.remittance || "Keep full audit trails for bank transfers."}\n- **Taxes**: ${da?.taxes || "Confirm withholding and local filing obligations."}\n\n- Next step: Walk through the step-by-step checklist and confirm the latest requirements with a licensed local adviser.`;
}
