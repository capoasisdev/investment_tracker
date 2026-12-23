import React, { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { CUR } from "../../data/countries";
import { ASSETS, PAIR_STATUS, STATUS } from "../../data/glossary";
import { SEED_DOCS } from "../../data/seedCountries";
import { cname } from "../../utils/formatters";
import { fxRate, getHomeCurrency, pairFindings, rulesAbout } from "../../utils/ruleEngine";
import { StatusBadge } from "../common/StatusBadge";

const pairSort = (a, b) =>
  STATUS[PAIR_STATUS[b.status]].r - STATUS[PAIR_STATUS[a.status]].r ||
  (b.verified ? 1 : 0) - (a.verified ? 1 : 0);

function PairItem({ item, title }) {
  const st = PAIR_STATUS[item.status];
  return (
    <div className={`pair-item ${STATUS[st].c}${item.verified ? "" : " unv"}`}>
      <div className="row">
        <b>{title}</b>
        <StatusBadge status={st} />
        {!item.verified && (
          <span className="badge s-unv">Unverified — from news/law-firm source</span>
        )}
        <span className="small muted">
          {item.assets.includes("all")
            ? "All investments"
            : item.assets
                .map((a) => (a === "business" ? "Business" : ASSETS[a]?.name || a))
                .join(", ")}
        </span>
      </div>
      <p style={{ margin: "6px 0" }}>{item.text}</p>
      <p className="small muted" style={{ margin: 0 }}>
        {item.verified
          ? "✓ Checked against an official source"
          : "Not yet checked against an official source"}
        {item.lastVerified ? ` on ${item.lastVerified}` : ""}
        {item.sourceUrl && (
          <>
            {" "}
            ·{" "}
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
              {item.authority || item.sourceTitle || "Source"}
              {item.provision ? ` — ${item.provision}` : ""}
            </a>
          </>
        )}
        {item.effective ? ` · in force since ${item.effective}` : ""}
      </p>
    </div>
  );
}

export function CountryPairCard({ asset }) {
  const { profile, docs } = useApp();
  if (!profile.origin || !profile.dest || (profile.origin === profile.dest && !profile.citizenship)) {
    return null;
  }

  const assets = asset ? [asset] : ["property", "listed", "deposits", "business"];
  const seen = new Set();
  const items = [];
  let missing = [];
  let checked = [];

  assets.forEach((a) => {
    const f = pairFindings(profile, a, docs);
    missing = f.missing;
    checked = f.checked;
    f.items.forEach((e) => {
      if (!seen.has(e.text)) {
        seen.add(e.text);
        items.push(e);
      }
    });
  });

  const missingNames = [...new Set(missing)].map(cname).join(" and ");
  const who = [
    cname(profile.origin),
    profile.citizenship && profile.citizenship !== profile.origin
      ? `${cname(profile.citizenship)} citizen`
      : "",
  ]
    .filter(Boolean)
    .join(" / ");

  const sorted = [...items].sort(pairSort);
  const gaps = checked.flatMap((r) =>
    r.notAvailable.map((t, i) => (
      <li key={`${r.code}-${i}`}>
        {cname(r.code)}: {t}
      </li>
    ))
  );

  const isDomestic =
    profile.origin === profile.dest &&
    (!profile.citizenship || profile.citizenship === profile.dest);

  const cardTone = items.some((e) => PAIR_STATUS[e.status] === "Restricted")
    ? " is-bad"
    : items.length > 0
      ? " is-warn"
      : "";

  const checkedDate = checked
    .map((r) => r.asOf)
    .filter(Boolean)
    .sort()[0];

  return (
    <section className={`pair-sec${cardTone}`}>
      <div className="res-in">
        <div className="pc-head">
          <h2>
            {isDomestic ? "Home market status" : "Country-to-country rules"}
          </h2>
          <span className={`pc-route${cardTone === " is-bad" ? " pc-card-bad" : cardTone === " is-warn" ? " pc-card-warn" : ""}`}>
            {isDomestic ? "No cross-border restrictions" : `${who} → ${cname(profile.dest)}`}
          </span>
        </div>

        {sorted.length > 0 && (
          <>
            <p className="pc-sub">
              These rules apply because of your citizenship or where you live, and they override the
              general rules below.
            </p>
            {sorted.map((e, i) => (
              <PairItem
                key={i}
                item={e}
                title={
                  e.side === "dest"
                    ? `${cname(profile.dest)}'s rule`
                    : `${cname(e.from)}'s rule`
                }
              />
            ))}
          </>
        )}

        {sorted.length === 0 && missing.length === 0 && (
          <p className="pc-msg">
            {isDomestic
              ? `You are viewing your home country (${cname(profile.dest)}). Standard domestic investor rules apply.`
              : `No country-specific restriction found between these countries in our research${checkedDate ? ` (last checked ${checkedDate})` : ""}. General foreign-investor rules still apply.`}
          </p>
        )}

        {missing.length > 0 && (
          <p className="na-box" style={{ margin: "10px 0 0" }}>
            <b>Data not available:</b> country-to-country restrictions for {missingNames} haven't
            been researched yet. Don't assume there are none — check with {missingNames}'s central
            bank or investment authority before investing.
          </p>
        )}

        {gaps.length > 0 && (
          <details style={{ marginTop: 8 }}>
            <summary className="small">What we couldn't confirm</summary>
            <ul className="small">{gaps}</ul>
          </details>
        )}
      </div>
    </section>
  );
}

export function NotResearchedCard() {
  const { profile, docs, loadDoc } = useApp();
  const [restrLoaded, setRestrLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const keys = Object.keys(SEED_DOCS).filter((k) => k.startsWith("restrictions/"));
    Promise.all(keys.map((k) => loadDoc(k))).then(() => {
      if (active) setRestrLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [loadDoc]);

  const code = profile.dest;
  const name = cname(code);
  const h = getHomeCurrency(profile, docs);
  const dc = CUR[code] || "";
  const fx = docs["fx/latest"]?.data;
  const r = h && dc && h !== dc ? fxRate(h, dc, profile, docs) : null;
  const nR = Object.keys(docs).filter((k) => k.startsWith("restrictions/")).length;
  const rules = rulesAbout(code, docs);

  return (
    <div className="card nr">
      <div className="card-h">
        <h2>{name} hasn't been researched yet</h2>
        <span className="badge s-unv">Not yet researched</span>
      </div>
      <p style={{ maxWidth: "68ch" }}>
        We only show rules and figures that have been checked against official sources, and{" "}
        {name} isn't covered in the reference dataset yet. Here is what we can already tell you.
      </p>

      <div className="grid g2">
        <div className="tile">
          <div className="k">Exchange rate{dc ? ` · ${dc}` : ""}</div>
          {!dc ? (
            <div className="v" style={{ fontSize: 16 }}>
              Not listed
            </div>
          ) : h === dc ? (
            <>
              <div className="nr-fx">{dc}</div>
              <div className="s">Same currency as yours</div>
            </>
          ) : r ? (
            <>
              <div className="nr-fx num">
                1 {h} = {(+r).toPrecision(4)} {dc}
              </div>
              <div className="s">
                1 {dc} = {(1 / r).toPrecision(4)} {h}
                {fx?.date ? ` · rates of ${fx.date}` : ""}
              </div>
            </>
          ) : (
            <>
              <div className="nr-fx">{dc}</div>
              <div className="s">
                {fx ? `No stored rate for ${dc} yet` : "Exchange rates haven't loaded"}
              </div>
            </>
          )}
        </div>

        <div className="tile">
          <div className="k">Research queue</div>
          <div className="nr-fx" style={{ fontSize: 17 }}>
            Queued for research
          </div>
          <div className="s">
            Countries people open most are researched first. Your visit has been noted locally.
          </div>
        </div>
      </div>

      <h3 style={{ margin: "20px 0 4px" }}>Rules other countries apply to {name}</h3>
      {!restrLoaded ? (
        <p className="small muted">
          <span className="spin" /> Checking other countries' rules…
        </p>
      ) : rules.length > 0 ? (
        rules.map((e, i) => (
          <PairItem
            key={i}
            item={e}
            title={
              e.dir === "in"
                ? `${cname(e.from)}'s rule for investors from ${name}`
                : `${cname(e.from)}'s rule for its residents investing in ${name}`
            }
          />
        ))
      ) : (
        <p className="small muted" style={{ margin: "6px 0 0" }}>
          None of the {nR} countries researched so far has a rule that names {name}. That doesn't
          mean there are none.
        </p>
      )}
    </div>
  );
}
