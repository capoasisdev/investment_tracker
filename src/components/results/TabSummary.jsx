import React from "react";
import { useApp } from "../../context/AppContext";
import { COUNTRIES } from "../../data/countries";
import { ASSETS, STATUS } from "../../data/glossary";
import { cname } from "../../utils/formatters";
import { assessAll, bottomLine } from "../../utils/ruleEngine";
import { NextCard } from "./NextCard";
import { ProvidersCard } from "./ProvidersCard";

export function AskInline({ fields }) {
  const { profile, updateProfile, docs, loadRoute } = useApp();
  const D = docs[`dest/${profile.dest}`]?.data;

  const Q = {
    citizenship: ["Which passport do you hold?", null],
    destRes: [
      `Do you have a visa or residence permit for ${cname(profile.dest)}?`,
      [
        ["none", "No"],
        ["temporary", "Temporary visa"],
        ["permanent", "Permanent residence"],
      ],
    ],
    originRes: [
      `Do you pay tax in ${cname(profile.origin)}?`,
      [
        ["resident", "Yes"],
        ["nonresident", "No"],
      ],
    ],
    propCategory: [
      "What kind of property?",
      [
        ["residential", "A home"],
        ["commercial", "Shop or office"],
        ["agricultural", "Farm land"],
      ],
    ],
    diaspora: [
      `Do you hold ${D?.diasporaLabel || "an overseas-citizen status"}?`,
      [
        ["yes", "Yes"],
        ["no", "No"],
      ],
    ],
  };

  const setVal = (f, val) => {
    updateProfile((prev) => {
      const next = { ...prev };
      if (f === "destRes") {
        next.destRes = val;
        next.visa = { ...prev.visa };
        if (val === "unsure") delete next.visa[prev.dest];
        else next.visa[prev.dest] = val;
      } else if (f === "diaspora") {
        next.diaspora = val;
        next.diasporaCountries = prev.diasporaCountries.filter((c) => c !== prev.dest);
        if (val === "yes") next.diasporaCountries.push(prev.dest);
      } else {
        next[f] = val;
      }
      return next;
    });
    if (f === "citizenship") {
      setTimeout(() => loadRoute(), 0);
    }
  };

  return (
    <div className="askbox">
      {fields.map((f) => {
        const q = Q[f];
        if (!q) return null;
        return (
          <div key={f} className="askq">
            <b>{q[0]}</b>
            <div className="row" style={{ marginTop: 6 }}>
              {q[1] ? (
                q[1].map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    className="btn"
                    onClick={() => setVal(f, v)}
                  >
                    {l}
                  </button>
                ))
              ) : (
                <select
                  aria-label={q[0]}
                  value={profile.citizenship}
                  onChange={(e) => setVal("citizenship", e.target.value)}
                  style={{ maxWidth: 280 }}
                >
                  <option value="">Choose…</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function StepsCard({ steps, title }) {
  const { askQuestion } = useApp();
  if (!steps?.length) return null;
  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div className="card-h">
        <h2>{title}</h2>
        <span className="small muted">Tap a step for practical help</span>
      </div>
      <ol className="flow">
        {steps.map(([t, d], i) => (
          <li key={i}>
            <span className="n">{i + 1}</span>
            <div className="fb">
              <b>{t}</b>
              <div className="muted">{d}</div>
              <button
                type="button"
                className="linkbtn"
                onClick={() => {
                  askQuestion(
                    `Explain in practical detail how I complete this step for my situation: "Step ${
                      i + 1
                    } of ${steps.length} — ${t}: ${d}". Say who I deal with, which documents I need, roughly how long it takes, and common mistakes to avoid.`,
                    t
                  );
                  requestAnimationFrame(() =>
                    document.querySelector(".card.next")?.scrollIntoView({ behavior: "smooth", block: "start" })
                  );
                }}
              >
                How do I do this? →
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function VerifyCard({ items }) {
  const { askQuestion } = useApp();
  if (!items?.length) return null;
  return (
    <details className="card">
      <summary>
        <b>Before you act — double-check these</b>{" "}
        <span className="small muted">
          ({items.length} {items.length === 1 ? "thing that often changes" : "things that often change"})
        </span>
      </summary>
      <ul className="vlist">
        {items.map((v, i) => (
          <li key={i}>
            <span aria-hidden="true">•</span>
            <div>
              {v}{" "}
              <button
                type="button"
                className="linkbtn"
                onClick={() => {
                  askQuestion(
                    `How can I check this myself before acting: "${v}"? Tell me where to look, what to ask, and what would be a red flag.`,
                    `How to check: ${v}`
                  );
                  requestAnimationFrame(() =>
                    document.querySelector(".card.next")?.scrollIntoView({ behavior: "smooth", block: "start" })
                  );
                }}
              >
                How to check →
              </button>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function SideLine({ label, res }) {
  const st = STATUS[res.status] || STATUS.Unverified;
  return (
    <div className="sideline">
      <span className={`si ${st.c}`}>{st.icon}</span>
      <div>
        <b>{label}</b> — {st.plain.toLowerCase()}
        <div className="small muted">{res.text}</div>
        {res.group && (
          <div className="small faint">You're treated as: {res.group.label}</div>
        )}
      </div>
    </div>
  );
}

export function TabSummary() {
  const { profile, docs, anyLoading, setTab } = useApp();
  const AS = assessAll(profile, docs, anyLoading);
  const cur = AS[profile.asset];
  const O = docs[`origin/${profile.origin}`]?.data;
  const D = docs[`dest/${profile.dest}`]?.data;

  const missing = [...new Set([...cur.origin.missing, ...cur.dest.missing])];
  const st = STATUS[cur.overall];
  const loading = (cur.origin.pending || cur.dest.pending) && anyLoading;

  const head = loading
    ? `Checking whether you can ${ASSETS[profile.asset].verb} in ${cname(profile.dest)}…`
    : cur.overall === "Available"
    ? `Yes — you can ${ASSETS[profile.asset].verb} in ${cname(profile.dest)}`
    : cur.overall === "Conditional"
    ? `Yes, you can ${ASSETS[profile.asset].verb} in ${cname(profile.dest)} — with conditions`
    : cur.overall === "Approval required"
    ? `You'd need approval to ${ASSETS[profile.asset].verb} in ${cname(profile.dest)}`
    : cur.overall === "Restricted"
    ? `You generally can't ${ASSETS[profile.asset].verb} in ${cname(profile.dest)}`
    : missing.length
    ? "One more answer needed"
    : "Not researched yet";

  const bl = !loading && !missing.length ? bottomLine(profile, docs, anyLoading) : null;
  const G = D?.assets[profile.asset];
  const steps = G?.steps || [];

  const ms = [`countries/${profile.dest}`, `dest/${profile.dest}`, `origin/${profile.origin}`]
    .map((k) => docs[k]?.meta)
    .filter(Boolean);
  const web = ms.every((m) => m.method === "web-researched");
  const updatedDate = ms.map((m) => m.researchedAt).filter(Boolean).sort()[0];

  return (
    <>
      <div className={`answer ${loading ? "s-unv" : st.c}`}>
        <div className="ans-icon">{loading ? <span className="spin big" /> : st.icon}</div>
        <div className="ans-body">
          <div className="ans-k">{ASSETS[profile.asset].name}</div>
          <h1>{head}</h1>
          {!loading && !missing.length && (
            <p>
              {cur.overall === "Restricted" || cur.overall === "Approval required"
                ? STATUS[cur.dest.status].r >= STATUS[cur.origin.status].r
                  ? cur.dest.text
                  : cur.origin.text
                : cur.dest.text || ""}
            </p>
          )}
          {missing.length > 0 && <AskInline fields={missing} />}
        </div>
      </div>

      {bl ? (
        <div className="card concl">
          <div className="card-h">
            <h2>Your bottom line</h2>
            <span className="tag offer">Ideas only — not advice</span>
          </div>
          <ol className="bl">
            {bl.pts.map(([k, v], i) => (
              <li key={i}>
                <b>{k}</b>
                <span>
                  {v.split("\n").map((line, j) => (
                    <React.Fragment key={j}>
                      {j > 0 && <br />}
                      {line}
                    </React.Fragment>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        cur.overall === "Unverified" &&
        !cur.origin.pending &&
        !cur.dest.pending &&
        missing.length === 0 && (
          <div className="card concl">
            <div className="card-h">
              <h2>Your bottom line</h2>
            </div>
            <p style={{ margin: 0 }}>
              We can't give a clear yes or no yet — the research didn't cover your exact situation
              for {ASSETS[profile.asset].name.toLowerCase()} in {cname(profile.dest)}. Use{" "}
              <b>Ask a question</b> below or check the official sources on the Sources tab.
            </p>
          </div>
        )
      )}

      {!loading && (
        <div className="card">
          <h3>Why — both countries' rules</h3>
          <SideLine label={`Taking money out of ${cname(profile.origin)}`} res={cur.origin} />
          <SideLine label={`Investing in ${cname(profile.dest)}`} res={cur.dest} />
          <p className="small muted" style={{ margin: "8px 0 0" }}>
            The answer is the stricter of the two. {O?.summary || ""}
          </p>
        </div>
      )}

      <StepsCard steps={steps} title="How it works, step by step" />
      <VerifyCard items={G?.verify || []} />
      {!loading && <ProvidersCard topic={profile.asset} />}
      {!loading && <NextCard />}

      {ms.length > 0 && (
        <p className="small muted prov">
          {web
            ? "✓ Researched from official sources"
            : "⚠ Outdated: treat unverified figures carefully"}{" "}
          · last updated {updatedDate || "—"} · not legal, tax or financial advice.{" "}
          <button
            type="button"
            className="linkbtn"
            style={{ padding: 0, fontSize: "inherit" }}
            onClick={() => setTab("sources")}
          >
            See sources
          </button>
        </p>
      )}
    </>
  );
}
