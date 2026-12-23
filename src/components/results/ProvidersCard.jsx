import React from "react";
import { useApp } from "../../context/AppContext";
import { PROV_FOR, PROV_GROUPS } from "../../data/glossary";
import { cname, hostFromUrl } from "../../utils/formatters";

export function ProvidersCard({ topic }) {
  const { profile, docs, jobs, provAll, setProvAll } = useApp();
  const path = `providers/${profile.dest}`;
  const P = docs[path]?.data;
  const job = jobs[path];

  if (!P) {
    return (
      <div className="card prov-card">
        <h2>Who can help you in {cname(profile.dest)}</h2>
        <p className="muted small" style={{ margin: 0 }}>
          {job?.status === "loading" ? (
            <>
              <span className="spin" /> Finding well-known agents, brokers and banks…
            </>
          ) : (
            "Provider directory not yet available for this country."
          )}
        </p>
      </div>
    );
  }

  const web = docs[path]?.meta?.method === "web-researched";
  const groups = PROV_FOR[topic] || PROV_FOR.property;
  const keys = provAll ? Object.keys(PROV_GROUPS) : groups;
  const sections = keys.filter((k) => P[k]?.length > 0);

  return (
    <div className="card prov-card">
      <div className="card-h">
        <h2>Who can help you in {cname(profile.dest)}</h2>
        <span className={`tag ${web ? "sale" : "offer"}`}>
          {web ? "Links checked" : "Links not yet checked"}
        </span>
      </div>
      <p className="small muted" style={{ margin: "-4px 0 12px" }}>
        Well-known firms that often work with foreign clients, listed by size — not an endorsement,
        and we receive nothing from them. Always check a firm's licence on the official register
        before you pay anything.
      </p>

      {sections.length > 0 ? (
        sections.map((k) => (
          <div key={k} className="pgroup">
            <h3>{PROV_GROUPS[k].t}</h3>
            <div className="plist">
              {P[k].map((x, idx) => (
                <div key={idx} className="pitem">
                  <div className="pn">
                    <b>{x.name}</b>
                    {x.type ? (
                      <>
                        {" "}
                        <span className="tag">{x.type}</span>
                      </>
                    ) : null}
                  </div>
                  {x.foreigners && <div className="small">{x.foreigners}</div>}
                  {x.note && <div className="small muted">{x.note}</div>}
                  {x.website ? (
                    <a
                      className="plink"
                      href={x.website}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                    >
                      {hostFromUrl(x.website)} ↗
                    </a>
                  ) : (
                    <span className="small faint">No website listed</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      ) : (
        <p className="muted small">No providers listed for this country yet.</p>
      )}

      <button
        type="button"
        className="btn sm ghost"
        onClick={() => setProvAll((v) => !v)}
      >
        {provAll ? "Show only what's relevant" : "Show all categories"}
      </button>
    </div>
  );
}
