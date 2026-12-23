import React from "react";
import { useApp } from "../../context/AppContext";
import { ASSETS, TOPICS } from "../../data/glossary";
import { cname } from "../../utils/formatters";
import { assessAll } from "../../utils/ruleEngine";
import { FlagImg } from "../common/FlagImg";
import { StatusBadge } from "../common/StatusBadge";
import { Tip } from "../common/Tip";

function RuleTable({ rules, asset }) {
  const labels = {
    originRes: "Tax resident",
    isCitizen: "Citizen",
    destRes: "Visa status",
    propCategory: "Property type",
  };
  return (
    <div className="tbl-wrap">
      <table>
        <tbody>
          {rules.map((r, idx) => {
            const conds = Object.entries(r.when).filter(
              ([f]) => !(f === "propCategory" && asset !== "property")
            );
            return (
              <tr key={idx}>
                <td className="small">
                  {conds.length > 0 ? (
                    conds.map(([f, v], j) => (
                      <React.Fragment key={f}>
                        {j > 0 && <br />}
                        {labels[f]}: {v.join(" / ")}
                      </React.Fragment>
                    ))
                  ) : (
                    <i>Otherwise</i>
                  )}
                </td>
                <td>
                  <StatusBadge status={r.result} />
                  <div className="small muted">{r.text}</div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TabRules() {
  const { profile, updateProfile, docs, anyLoading } = useApp();
  const O = docs[`origin/${profile.origin}`]?.data;
  const D = docs[`dest/${profile.dest}`]?.data;

  if (!O || !D) {
    return (
      <div className="card pending-box">
        {anyLoading ? <span className="spin big" /> : <span className="badge s-unv">Not yet researched</span>}
        <h2 style={{ marginTop: 12 }}>
          {anyLoading ? "Loading the rules…" : "We don't have the rules yet"}
        </h2>
      </div>
    );
  }

  const AS = assessAll(profile, docs, anyLoading);
  const a = profile.asset;
  const cur = AS[a];
  const o = cname(profile.origin);
  const d = cname(profile.dest);
  const glossFor = { remittance: "remittance", taxes: "withholding tax", repatriation: "repatriation" };
  const visibleTopics = TOPICS.filter(([k]) => O.assets[a][k] || D.assets[a][k]);
  const hasGaps = TOPICS.some(([k]) => !O.assets[a][k] || !D.assets[a][k]);

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        {Object.keys(ASSETS).map((x) => (
          <button
            key={x}
            type="button"
            className={`btn sm${x === a ? " primary" : ""}`}
            onClick={() => updateProfile({ asset: x })}
          >
            {ASSETS[x].name}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-h">
          <h2>{ASSETS[a].name}: what each country says</h2>
        </div>

        <div className="side-grid">
          <div className="hd blank" />
          <div className="hd">
            <FlagImg code={profile.origin} /> {o} — where you live
          </div>
          <div className="hd">
            <FlagImg code={profile.dest} /> {d} — where you invest
          </div>

          <div className="lab">Are you allowed?</div>
          <div className="cell" data-side={o}>
            <StatusBadge status={cur.origin.status} />
            <div style={{ marginTop: 6 }}>{cur.origin.text}</div>
            {cur.origin.group && (
              <div className="small faint" style={{ marginTop: 4 }}>
                Treated as: {cur.origin.group.label}
              </div>
            )}
          </div>
          <div className="cell" data-side={d}>
            <StatusBadge status={cur.dest.status} />
            <div style={{ marginTop: 6 }}>{cur.dest.text}</div>
            {cur.dest.group && (
              <div className="small faint" style={{ marginTop: 4 }}>
                Treated as: {cur.dest.group.label}
              </div>
            )}
          </div>

          {visibleTopics.map(([k, l]) => (
            <React.Fragment key={k}>
              <div className="lab">
                {l} {glossFor[k] && <Tip term={glossFor[k]} />}
              </div>
              <div className="cell" data-side={o}>
                {O.assets[a][k] || <span className="na">Not confirmed</span>}
              </div>
              <div className="cell" data-side={d}>
                {D.assets[a][k] || <span className="na">Not confirmed</span>}
              </div>
            </React.Fragment>
          ))}
        </div>

        {hasGaps && (
          <p className="partial">Some figures not yet confirmed from official sources.</p>
        )}
      </div>

      <details className="card">
        <summary>
          <b>Show every rule (for experts)</b>
        </summary>
        <div className="grid g2" style={{ marginTop: 12 }}>
          <div>
            <h3>{o} (outbound)</h3>
            <RuleTable rules={O.assets[a].rules} asset={a} />
          </div>
          <div>
            <h3>{d} (inbound, by citizenship group)</h3>
            {Object.entries(D.assets[a].rules).map(([g, rs]) => {
              const gLabel =
                g === "citizen"
                  ? `${d} citizens`
                  : g === "other"
                  ? "Other foreigners"
                  : g === "diaspora"
                  ? D.diasporaLabel
                  : D.groups.find((x) => x.id === g)?.label || g;
              return (
                <div key={g}>
                  <div className="small muted" style={{ margin: "8px 0 4px" }}>
                    {gLabel}
                  </div>
                  <RuleTable rules={rs} asset={a} />
                </div>
              );
            })}
          </div>
        </div>
      </details>
    </>
  );
}
