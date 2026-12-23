import { CMAP } from "../data/countries";
import { ASSETS, FIELD_VALUES, PAIR_ASSETS, PAIR_STATUS, STATUS, TYPES } from "../data/glossary";
import { A, N, S, cname } from "./formatters";

export function cleanSources(arr) {
  return A(arr)
    .slice(0, 10)
    .map((s) => ({
      publisher: S(s?.publisher, 120),
      title: S(s?.title, 160),
      url: /^https:\/\/[^\s"'<>]+$/.test(String(s?.url || "")) ? String(s.url) : "",
      covers: S(s?.covers, 160),
    }))
    .filter((s) => s.publisher);
}

const conf = (c) => (["high", "medium", "low"].includes(c) ? c : "medium");

export function cleanRules(arr, allowed) {
  const out = [];
  for (const r of A(arr)) {
    const when = {};
    const raw = Object.entries(r?.when || {});
    for (const [f, vals] of raw) {
      if (!allowed.includes(f)) continue;
      const v = A(vals).map(String).filter((x) => FIELD_VALUES[f].includes(x));
      if (v.length) when[f] = v;
    }
    if (raw.length && !Object.keys(when).length) continue;
    out.push({
      when,
      result: STATUS[r?.result] && r.result !== "Unverified" ? r.result : "Unverified",
      text: S(r?.text, 400),
    });
  }
  if (!out.length || Object.keys(out[out.length - 1].when).length) {
    out.push({ when: {}, result: "Unverified", text: "The research didn't cover this case." });
  }
  return out.slice(0, 12);
}

const topics = (x) => ({
  documents: S(x?.documents, 400),
  accounts: S(x?.accounts, 400),
  remittance: S(x?.remittance, 400),
  taxes: S(x?.taxes, 400),
  repatriation: S(x?.repatriation, 400),
});

const loanRow = (r) => ({
  rate: N(r?.rate),
  range: S(r?.range, 40),
  asOf: S(r?.asOf, 10),
  note: S(r?.note, 160),
});

export function cleanRestrictions(d, code) {
  d = d && typeof d === "object" ? d : {};
  const codes = (a) =>
    A(a)
      .map((x) => String(x || "").toUpperCase())
      .filter((x) => CMAP[x]);
  const ent = (x) => ({
    countries: codes(x?.countries),
    basis: ["citizen", "resident", "entity", "any"].includes(x?.basis) ? x.basis : "any",
    assets: A(x?.assets).filter((a) => PAIR_ASSETS.includes(a)),
    status: PAIR_STATUS[x?.status] ? x.status : "Conditional",
    text: S(x?.text, 600),
    sourceTitle: S(x?.source?.title, 200),
    sourceUrl: /^https:\/\//.test(String(x?.source?.url || "")) ? String(x.source.url) : "",
    authority: S(x?.source?.authority, 120),
    provision: S(x?.source?.provision, 160),
    effective: S(x?.effective, 40),
    verified: x?.verified === true,
    lastVerified: S(x?.lastVerified, 10),
  });
  const ok = (e) => e.countries.length && e.assets.length && e.text;
  return {
    code,
    asOf: S(d.asOf, 10),
    coverage: S(d.coverage, 400),
    inbound: A(d.inbound).map(ent).filter(ok),
    outbound: A(d.outbound).map(ent).filter(ok),
    notAvailable: A(d.notAvailable).map((x) => S(x, 300)).filter(Boolean),
  };
}

export function cleanCountry(d, code) {
  d = d && typeof d === "object" ? d : {};
  const rateRow = (r) => ({
    label: S(r?.label, 80),
    term: S(r?.term, 40),
    rate: N(r?.rate),
    kind: r?.kind === "benchmark" ? "benchmark" : "typical",
    asOf: S(r?.asOf, 10),
  });
  const freq = d.rentFrequency === "weekly" ? "weekly" : "monthly";
  return {
    code,
    name: S(d.name, 80) || cname(code),
    asOf: S(d.asOf, 10),
    currency: {
      code: S(d.currency?.code, 3).toUpperCase() || "USD",
      name: S(d.currency?.name, 60),
    },
    usdRate: N(d.usdRate),
    usdRateAsOf: S(d.usdRateAsOf, 10),
    centralBank: S(d.centralBank, 120),
    majorBanks: A(d.majorBanks).slice(0, 8).map((x) => S(x, 80)),
    economy: {
      inflation: N(d.economy?.inflation),
      inflationAsOf: S(d.economy?.inflationAsOf, 10),
    },
    loans: {
      home: loanRow(d.loans?.home),
      car: loanRow(d.loans?.car),
      personal: loanRow(d.loans?.personal),
      downPayment: S(d.loans?.downPayment, 300),
      eligibility: {
        citizens: S(d.loans?.eligibility?.citizens, 300),
        residents: S(d.loans?.eligibility?.residents, 300),
        nonResidents: S(d.loans?.eligibility?.nonResidents, 300),
      },
    },
    hasLoans: !!(d.loans && typeof d.loans === "object"),
    policyRate: {
      name: S(d.policyRate?.name, 80) || "Policy rate",
      rate: N(d.policyRate?.rate),
      asOf: S(d.policyRate?.asOf, 10),
    },
    mortgageRates: A(d.mortgageRates).slice(0, 5).map(rateRow),
    depositRates: A(d.depositRates).slice(0, 5).map(rateRow),
    rentFrequency: freq,
    property: {
      foreignOwnership: S(d.property?.foreignOwnership, 400),
      acquisitionCostNote: S(d.property?.acquisitionCostNote, 300),
      areas: A(d.property?.areas)
        .slice(0, 10)
        .map((x, i) => ({
          id: `${code}-a${i}`,
          area: S(x?.area, 80) || `Area ${i + 1}`,
          city: S(x?.city, 60),
          type: TYPES[x?.type] ? x.type : "apartment",
          priceKind: ["asking", "sale", "estimate"].includes(x?.priceKind)
            ? x.priceKind
            : "estimate",
          price: N(x?.price),
          rent: N(x?.rent),
          rentFreq: freq,
          vacancy: N(x?.vacancyPct),
          expenses: N(x?.annualExpenses),
          acq: N(x?.acquisitionCosts),
          note: S(x?.note, 200),
          ppm2: N(x?.pricePerM2) > 0 ? N(x?.pricePerM2) : null,
          size: N(x?.sizeM2) > 0 ? N(x?.sizeM2) : null,
        })),
    },
    market: {
      exchange: S(d.market?.exchange, 140),
      regulator: S(d.market?.regulator, 140),
      settlement: S(d.market?.settlement, 200),
      foreignAccess: S(d.market?.foreignAccess, 500),
      instruments: A(d.market?.instruments)
        .slice(0, 10)
        .map((x, i) => ({
          id: `${code}-i${i}`,
          name: S(x?.name, 90),
          ticker: S(x?.ticker, 20),
          type: ["Stock", "ETF", "REIT", "Bond"].includes(x?.type) ? x.type : "Stock",
          divYield: N(x?.divYield),
          bondYield: N(x?.bondYield),
          tr5: N(x?.tr5),
        })),
    },
    tax: {
      dividendWithholding: S(d.tax?.dividendWithholding, 250),
      interestWithholding: S(d.tax?.interestWithholding, 250),
      rentalIncome: S(d.tax?.rentalIncome, 250),
      capitalGains: S(d.tax?.capitalGains, 250),
    },
    sources: cleanSources(d.sources),
    confidence: conf(d.confidence),
    caveats: A(d.caveats).slice(0, 6).map((x) => S(x, 300)),
  };
}

export function cleanOrigin(d, code) {
  d = d && typeof d === "object" ? d : {};
  const assets = {};
  for (const a of Object.keys(ASSETS)) {
    const x = d.assets?.[a] || {};
    assets[a] = { ...topics(x), rules: cleanRules(x.rules, ["originRes", "isCitizen"]) };
  }
  return {
    code,
    name: S(d.name, 80) || cname(code),
    asOf: S(d.asOf, 10),
    currency: S(d.currency, 3).toUpperCase(),
    summary: S(d.summary, 400),
    assets,
    sources: cleanSources(d.sources),
    confidence: conf(d.confidence),
  };
}

export function cleanDest(d, code) {
  d = d && typeof d === "object" ? d : {};
  const groups = A(d.groups)
    .slice(0, 8)
    .map((g) => ({
      id: S(g?.id, 30).replace(/[^a-z0-9_]/gi, "").toLowerCase(),
      label: S(g?.label, 80),
      countries: A(g?.countries)
        .map((c) => S(c, 2).toUpperCase())
        .filter((c) => CMAP[c]),
    }))
    .filter((g) => g.id && !["citizen", "other", "diaspora"].includes(g.id) && g.countries.length);
  const diasporaLabel = S(d.diasporaLabel, 80);
  const ids = ["citizen", ...(diasporaLabel ? ["diaspora"] : []), ...groups.map((g) => g.id), "other"];
  const assets = {};
  for (const a of Object.keys(ASSETS)) {
    const x = d.assets?.[a] || {};
    const rules = {};
    for (const id of ids) {
      if (x.rules?.[id]) rules[id] = cleanRules(x.rules[id], ["destRes", "propCategory"]);
    }
    if (!rules.other) rules.other = cleanRules([], []);
    assets[a] = {
      ...topics(x),
      rules,
      steps: A(x.steps)
        .slice(0, 8)
        .map((s) =>
          Array.isArray(s)
            ? [S(s[0], 80), S(s[1], 300)]
            : [S(s?.title, 80), S(s?.detail || s?.text, 300)]
        )
        .filter((s) => s[0]),
      verify: A(x.verify).slice(0, 8).map((v) => S(v, 200)),
    };
  }
  return {
    code,
    name: S(d.name, 80) || cname(code),
    asOf: S(d.asOf, 10),
    currency: S(d.currency, 3).toUpperCase(),
    diasporaLabel,
    groups,
    assets,
    sources: cleanSources(d.sources),
    confidence: conf(d.confidence),
  };
}

export function cleanBusiness(d, code) {
  d = d && typeof d === "object" ? d : {};
  const groups = A(d.groups)
    .slice(0, 8)
    .map((g) => ({
      id: S(g?.id, 30).replace(/[^a-z0-9_]/gi, "").toLowerCase(),
      label: S(g?.label, 80),
      countries: A(g?.countries)
        .map((c) => S(c, 2).toUpperCase())
        .filter((c) => CMAP[c]),
    }))
    .filter((g) => g.id && !["citizen", "other", "diaspora"].includes(g.id) && g.countries.length);
  const diasporaLabel = S(d.diasporaLabel, 80);
  const ids = ["citizen", ...(diasporaLabel ? ["diaspora"] : []), ...groups.map((g) => g.id), "other"];
  const rules = {};
  for (const id of ids) {
    if (d.ownershipRules?.[id]) rules[id] = cleanRules(d.ownershipRules[id], ["destRes"]);
  }
  if (!rules.other) rules.other = cleanRules([], []);
  return {
    code,
    name: S(d.name, 80) || cname(code),
    asOf: S(d.asOf, 10),
    currency: S(d.currency, 3).toUpperCase(),
    diasporaLabel,
    groups,
    summary: S(d.summary, 500),
    rules,
    assets: null,
    entities: A(d.entities)
      .slice(0, 8)
      .map((e, i) => ({
        id: `${code}-e${i}`,
        name: S(e?.name, 80),
        localName: S(e?.localName, 80),
        foreignOwnership: S(e?.foreignOwnership, 120),
        minCapital: N(e?.minCapital),
        minCapitalNote: S(e?.minCapitalNote, 160),
        liability: S(e?.liability, 30),
        localDirector: S(e?.localDirector, 140),
        setupTime: S(e?.setupTime, 40),
        setupCost: N(e?.setupCost),
        setupCostNote: S(e?.setupCostNote, 140),
        bestFor: S(e?.bestFor, 160),
      }))
      .filter((e) => e.name),
    zones: A(d.zones)
      .slice(0, 8)
      .map((z) => ({
        name: S(z?.name, 90),
        benefits: S(z?.benefits, 200),
        minCapital: N(z?.minCapital),
        note: S(z?.note, 160),
      }))
      .filter((z) => z.name),
    founderVisas: A(d.founderVisas)
      .slice(0, 6)
      .map((v) => ({
        name: S(v?.name, 90),
        minInvestment: N(v?.minInvestment),
        note: S(v?.note, 200),
      }))
      .filter((v) => v.name),
    restrictedSectors: A(d.restrictedSectors).slice(0, 12).map((x) => S(x, 120)),
    taxes: {
      corporateTax: S(d.taxes?.corporateTax, 200),
      vat: S(d.taxes?.vat, 200),
      dividendWithholding: S(d.taxes?.dividendWithholding, 200),
      payroll: S(d.taxes?.payroll, 200),
    },
    requirements: {
      registeredAddress: S(d.requirements?.registeredAddress, 200),
      bankAccount: S(d.requirements?.bankAccount, 200),
      licences: S(d.requirements?.licences, 200),
      accounting: S(d.requirements?.accounting, 200),
    },
    steps: A(d.steps)
      .slice(0, 10)
      .map((s) =>
        Array.isArray(s)
          ? [S(s[0], 80), S(s[1], 300)]
          : [S(s?.title, 80), S(s?.detail || s?.text, 300)]
      )
      .filter((s) => s[0]),
    verify: A(d.verify).slice(0, 8).map((v) => S(v, 200)),
    sources: cleanSources(d.sources),
    confidence: conf(d.confidence),
  };
}

export function cleanBizout(d, code) {
  d = d && typeof d === "object" ? d : {};
  return {
    code,
    name: S(d.name, 80) || cname(code),
    asOf: S(d.asOf, 10),
    summary: S(d.summary, 300),
    rules: cleanRules(d.rules, ["originRes", "isCitizen"]),
    limits: S(d.limits, 300),
    approvals: S(d.approvals, 300),
    reporting: S(d.reporting, 300),
    taxes: S(d.taxes, 300),
    repatriation: S(d.repatriation, 300),
    sources: cleanSources(d.sources),
    confidence: conf(d.confidence),
  };
}

export function cleanProviders(d, code) {
  d = d && typeof d === "object" ? d : {};
  const url = (u) => (/^https:\/\/[^\s"'<>]+$/.test(String(u || "")) ? String(u) : "");
  const list = (arr) =>
    A(arr)
      .slice(0, 6)
      .map((x) => ({
        name: S(x?.name, 90),
        website: url(x?.website),
        foreigners: S(x?.foreigners, 160),
        note: S(x?.note || x?.covers || x?.what, 160),
        type: S(x?.type, 20),
      }))
      .filter((x) => x.name);
  return {
    code,
    name: S(d.name, 80) || cname(code),
    asOf: S(d.asOf, 10),
    realEstate: list(d.realEstate),
    stockBrokers: list(d.stockBrokers),
    banks: list(d.banks),
    companyFormation: list(d.companyFormation),
    lawyers: list(d.lawyers),
    regulators: list(d.regulators),
    confidence: conf(d.confidence),
  };
}

export function cleanFx(d) {
  d = d && typeof d === "object" ? d : {};
  const rates = {};
  for (const [k, v] of Object.entries(d.rates || {})) {
    const n = N(v);
    if (/^[a-z]{3}$/i.test(k) && n && n > 0) rates[k.toUpperCase()] = n;
  }
  return { date: S(d.date, 10), source: S(d.source, 200), rates };
}

export const CLEAN = {
  restrictions: (d, c) => cleanRestrictions(d, c),
  providers: (d, c) => cleanProviders(d, c),
  countries: cleanCountry,
  origin: cleanOrigin,
  dest: cleanDest,
  fx: (d) => cleanFx(d),
  business: (d, c) => cleanBusiness(d, c),
  bizout: (d, c) => cleanBizout(d, c),
};
