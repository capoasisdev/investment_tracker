import React from "react";
import { useApp } from "../../context/AppContext";
import { cname } from "../../utils/formatters";

export function TabSources() {
  const { profile, docs } = useApp();

  const items = [
    [`countries/${profile.dest}`, `${cname(profile.dest)}: banking, prices, markets`],
    [`dest/${profile.dest}`, `${cname(profile.dest)}: rules for foreign investors`],
    [`origin/${profile.origin}`, `${cname(profile.origin)}: rules for investing abroad`],
    ["fx/latest", "Exchange rates"],
  ];

  const src = items
    .flatMap(([k]) => docs[k]?.data?.sources || [])
    .filter(
      (s, i, arr) =>
        arr.findIndex((t) => (t.url || t.publisher) === (s.url || s.publisher)) === i
    );

  const renderMethod = (m) =>
    m === "web-researched" ? (
      <span className="tag sale">Checked against official sources</span>
    ) : m === "feed" ? (
      <span className="tag sale">Data feed</span>
    ) : (
      <span className="tag offer">Unverified reference</span>
    );

  return (
    <>
      <div className="card">
        <div className="card-h">
          <h2>Where this information comes from</h2>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Information</th>
                <th scope="col">How it was gathered</th>
                <th scope="col">Last updated</th>
                <th scope="col">Reflects</th>
              </tr>
            </thead>
            <tbody>
              {items.map(([k, label]) => {
                const d = docs[k];
                return (
                  <tr key={k}>
                    <td>
                      <b>{label}</b>
                    </td>
                    <td>{d ? renderMethod(d.meta.method) : <span className="tag">Not loaded</span>}</td>
                    <td className="small">
                      {d?.meta.researchedAt || d?.data?.date || (
                        <span className="na">Data not available</span>
                      )}
                    </td>
                    <td className="small">
                      {d?.data?.asOf || d?.data?.date || (
                        <span className="na">Data not available</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>
          Stored data includes curated reference snapshots and rates. Always confirm critical rules
          with official regulators before acting.
        </p>
      </div>

      <div className="card">
        <h2>Official websites to check</h2>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Organisation</th>
                <th scope="col">Covers</th>
                <th scope="col">Website</th>
              </tr>
            </thead>
            <tbody>
              {src.length > 0 ? (
                src.map((s, i) => (
                  <tr key={i}>
                    <td>
                      <b>{s.publisher}</b>
                      <div className="small muted">{s.title}</div>
                    </td>
                    <td className="small">{s.covers}</td>
                    <td className="small">
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {s.url.replace(/^https:\/\//, "")}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="muted small">
                    Nothing loaded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
