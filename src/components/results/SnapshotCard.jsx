import React from "react";
import { useApp } from "../../context/AppContext";
import { cname, pct } from "../../utils/formatters";
import {
  borrowGroup,
  fxRate,
  getHomeCurrency,
  isOutdated,
} from "../../utils/ruleEngine";
import { Tip } from "../common/Tip";

export function FreshBadge({ path, asOf }) {
  const { docs } = useApp();
  const meta = docs[path]?.meta;
  if (!meta) return null;
  if (isOutdated(meta, asOf)) {
    return (
      <span
        className="snap-fresh is-old"
        title="These figures came from older AI knowledge or are more than 6 months old."
      >
        Outdated — as of {asOf || meta.researchedAt || "unknown date"}; refresh queued
      </span>
    );
  }
  return (
    <span className="snap-fresh is-ok">
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20 6L9 17l-5-5" />
      </svg>
      <span>Official sources · {meta.researchedAt || asOf || ""}</span>
    </span>
  );
}

export function SnapshotCard() {
  const { profile, docs, anyLoading } = useApp();
  const C = docs[`countries/${profile.dest}`]?.data;

  if (!C) {
    return (
      <section className="snap-sec">
        <div className="res-in pending-box">
          {anyLoading ? (
            <span className="spin big" />
          ) : (
            <span className="snap-fresh">Not yet researched</span>
          )}
          <h2 style={{ marginTop: 10 }}>
            {anyLoading
              ? `Loading the basics for ${cname(profile.dest)}…`
              : `No figures for ${cname(profile.dest)} yet`}
          </h2>
          <p className="muted small">
            {anyLoading
              ? ""
              : "Queued for research — countries people open most are researched first."}
          </p>
        </div>
      </section>
    );
  }

  const h = getHomeCurrency(profile, docs);
  const dc = C.currency.code;
  const r = fxRate(h, dc, profile, docs);
  const fx = docs["fx/latest"]?.data;
  const bond = C.market.instruments.find((x) => x.type === "Bond" && x.bondYield != null);
  const dep = C.depositRates.find((x) => x.rate != null);
  const L = C.loans;
  const [gk, gl] = borrowGroup(profile);

  let hidden = 0;
  const items = [];
  const pushCell = (key, title, val, sub) => {
    if (val == null) {
      hidden++;
      return;
    }
    items.push(
      <div key={key} className="snap-cell">
        <div className="snap-k">{title}</div>
        <div className="snap-v num">{val}</div>
        {sub && <div className="snap-s">{sub}</div>}
      </div>
    );
  };

  const pushLoan = (key, title, row) => {
    const val = row?.rate != null ? pct(row.rate, 2) : row?.range ? row.range : null;
    const sub = [
      row?.range && row?.rate != null ? `Usually ${row.range}` : "",
      row?.note || "",
    ]
      .filter(Boolean)
      .join(" · ");
    pushCell(key, title, val, sub);
  };

  const homeLoanFallback =
    L.home.rate != null || L.home.range
      ? L.home
      : {
          rate: C.mortgageRates.find((x) => x.rate != null)?.rate ?? null,
          note: C.mortgageRates.find((x) => x.rate != null)?.label ?? "",
        };

  const elig = [
    ["Citizens", L.eligibility.citizens],
    ["Foreign residents", L.eligibility.residents],
    ["Non-residents", L.eligibility.nonResidents],
  ].filter((x) => x[1]);

  pushCell(
    "cur",
    "Currency",
    <span className="snap-cur-row">
      <span>{dc}</span>
      {C.currency.name && <span className="snap-cur-name">{C.currency.name}</span>}
    </span>,
    h && r && h !== dc ? (
      <span className="snap-fx">
        1 {h} = {(+r).toPrecision(4)} {dc}
        {fx?.date ? ` · ${fx.date}` : ""}
      </span>
    ) : (
      "Local currency"
    )
  );
  pushCell(
    "pol",
    <>
      Central bank rate <Tip term="policy rate" />
    </>,
    C.policyRate.rate != null ? pct(C.policyRate.rate, 2) : null,
    `${C.policyRate.name}${C.policyRate.asOf ? ` · as of ${C.policyRate.asOf}` : ""}`
  );
  pushCell(
    "inf",
    "Inflation",
    C.economy.inflation != null ? pct(C.economy.inflation, 1) : null,
    C.economy.inflationAsOf ? `Yearly, ${C.economy.inflationAsOf}` : "Yearly price rise"
  );
  pushCell(
    "dep",
    "Savings / fixed deposit",
    dep ? pct(dep.rate, 2) : null,
    dep?.label || ""
  );
  pushLoan("home", "Home loan", homeLoanFallback);
  pushLoan("car", "Car loan", L.car);
  pushLoan("pers", "Personal loan", L.personal);
  pushCell(
    "bond",
    <>
      10-yr government bond <Tip term="bond yield" />
    </>,
    bond ? pct(bond.bondYield, 2) : null,
    "Yield per year"
  );

  return (
    <section className="snap-sec" aria-labelledby="snap-heading">
      <div className="res-in">
        <div className="res-sec-head">
          <h2 id="snap-heading">{C.name} at a glance</h2>
          <FreshBadge path={`countries/${profile.dest}`} asOf={C.asOf} />
        </div>

        <div className="snap-matrix">{items}</div>

        {C.hasLoans && (L.eligibility[gk] || elig.length > 0 || L.downPayment) && (
          <div className="snap-borrow">
            <div className="snap-borrow-head">
              <b>Can you borrow here?</b>
              <span className="snap-borrow-grp">{gl}</span>
            </div>
            <p className="snap-borrow-main">
              {L.eligibility[gk] || (
                <span className="na">Not yet confirmed for your group</span>
              )}
            </p>
            {L.downPayment && (
              <p className="snap-borrow-sub">
                Typical home loan deposit: {L.downPayment}
              </p>
            )}
            {elig.length > 0 && (
              <details className="snap-borrow-more">
                <summary>
                  <span>Rules for other groups</span>
                  <svg
                    className="snap-chev"
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <div className="snap-elig-list">
                  {elig.map(([k, v]) => (
                    <div key={k} className="snap-elig-row">
                      <span>{k}</span>
                      <span>{v}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        )}

        {(C.property.foreignOwnership || C.tax.dividendWithholding) && (
          <div className="snap-foot">
            {C.property.foreignOwnership && (
              <div className="snap-foot-item">
                <span className="snap-foot-k">Foreign property buyers</span>
                <span className="snap-foot-v">{C.property.foreignOwnership}</span>
              </div>
            )}
            {C.tax.dividendWithholding && (
              <div className="snap-foot-item">
                <span className="snap-foot-k">Dividend withholding tax</span>
                <span className="snap-foot-v">{C.tax.dividendWithholding}</span>
              </div>
            )}
          </div>
        )}

        {hidden > 0 && (
          <p className="snap-note">Some figures not yet confirmed from official sources.</p>
        )}
      </div>
    </section>
  );
}
