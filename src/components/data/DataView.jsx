import React, { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { CMAP, COUNTRIES } from "../../data/countries";
import { TYPES } from "../../data/glossary";
import { cname, csvCell, num, pct, rowYields } from "../../utils/formatters";
import { FlagImg } from "../common/FlagImg";

export function DataView() {
  const {
    profile,
    profileComplete,
    docs,
    coverage,
    loadCoverage,
    editorCountry,
    setEditorCountry,
    edited,
    editSandboxValue,
    resetSandboxCountry,
    openCountry,
    loadRoute,
    setView,
    setAssetChosen,
    setIsBiz,
    setTab,
    updateProfile,
    resetProp,
    reg,
    showToast,
  } = useApp();

  const [csvText, setCsvText] = useState("");

  useEffect(() => {
    if (!coverage) loadCoverage();
  }, [coverage, loadCoverage]);

  const loaded = Object.keys(docs)
    .filter((k) => k.startsWith("countries/"))
    .map((k) => k.split("/")[1]);

  useEffect(() => {
    if (!editorCountry || !docs[`countries/${editorCountry}`]) {
      const next = loaded.includes(profile.dest) ? profile.dest : loaded[0] || null;
      if (next !== editorCountry) setEditorCountry(next);
    }
  }, [docs, editorCountry, loaded, profile.dest, setEditorCountry]);

  const cov = coverage || { loading: true, countries: {}, origin: {}, dest: {} };
  const fx = docs["fx/latest"]?.data;
  const has = (k, c) => Boolean(cov[k]?.[c] || docs[`${k}/${c}`]);
  const full = COUNTRIES.filter(
    (c) => has("countries", c.code) && has("origin", c.code) && has("dest", c.code)
  ).length;
  const webN = Object.values(cov.countries || {}).filter(
    (x) => x.method === "web-researched"
  ).length;
  const storedCount = Object.keys(cov.countries || {}).filter((c) => CMAP[c]).length;
  const missingCount = COUNTRIES.length - storedCount;

  const ec = editorCountry;
  const c = ec ? docs[`countries/${ec}`]?.data : null;
  const isEdited = (k) => (edited.has(k) ? " changed" : "");

  const regList = reg.rec ? [reg.rec] : [];
  const copyRegCsv = async () => {
    const t = ["Name,Email,Lives in,Registered"]
      .concat(
        regList.map((r) =>
          [r.name, r.email, cname(r.livesIn || ""), r.createdAt].map(csvCell).join(",")
        )
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(t);
      showToast("Copied — paste into Excel or Google Sheets");
    } catch {
      setCsvText(t);
    }
  };

  const viewEditedResults = () => {
    if (!ec) return;
    resetProp();
    if (!profileComplete) {
      setView("profile");
      return;
    }
    const nextProfile = {
      ...profile,
      dest: ec,
      asset: "property",
      destRes: profile.visa[ec] || (profile.prCountries.includes(ec) ? "permanent" : "none"),
      diaspora: profile.diasporaCountries.includes(ec) ? "yes" : "no",
    };
    updateProfile(nextProfile);
    setView("results");
    setIsBiz(false);
    setAssetChosen(true);
    setTab("property");
    setTimeout(() => loadRoute(nextProfile, { biz: false, providers: true }), 0);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <h1 id="main-content" tabIndex={-1}>
        Data &amp; coverage{" "}
        <span className="tag offer" style={{ verticalAlign: "middle" }}>
          Admin / Sandbox
        </span>
      </h1>
      <p className="muted">
        Inspect dataset coverage, test live rate/property edits in this browser, and jump to any
        country.
      </p>

      <div className="card">
        <div className="card-h">
          <h2>Local registrations ({regList.length})</h2>
          {regList.length > 0 && (
            <button type="button" className="btn sm" onClick={copyRegCsv}>
              Copy as CSV
            </button>
          )}
        </div>
        {regList.length > 0 ? (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Lives in</th>
                  <th scope="col">Registered</th>
                </tr>
              </thead>
              <tbody>
                {regList.map((r, i) => (
                  <tr key={i}>
                    <td>{r.name || "—"}</td>
                    <td>{r.email}</td>
                    <td>{cname(r.livesIn || "")}</td>
                    <td className="small">{String(r.createdAt || "").slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted small" style={{ margin: 0 }}>
            No registrations saved in this browser yet.
          </p>
        )}
        {csvText && (
          <textarea
            readOnly
            rows={4}
            value={csvText}
            style={{ width: "100%", marginTop: 8 }}
          />
        )}
      </div>

      <div className="grid g4" style={{ marginBottom: 14 }}>
        <div className="kpi">
          <div className="k">Countries fully stored</div>
          <div className="v num">
            {cov.loading ? "…" : full}{" "}
            <span className="small muted">/ {COUNTRIES.length}</span>
          </div>
          <div className="s">profile + outbound + inbound rules</div>
        </div>
        <div className="kpi">
          <div className="k">Checked against official sources</div>
          <div className="v num">{cov.loading ? "…" : webN}</div>
          <div className="s">country profiles in reference dataset</div>
        </div>
        <div className="kpi">
          <div className="k">Exchange rates</div>
          <div className="v num">{fx ? Object.keys(fx.rates).length : "—"}</div>
          <div className="s">{fx ? `updated ${fx.date}` : "not loaded yet"}</div>
        </div>
        <div className="kpi">
          <div className="k">Missing</div>
          <div className="v num">{cov.loading ? "…" : missingCount}</div>
          <div className="s">countries queued on demand</div>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <h2>Coverage map</h2>
          <div className="row small">
            <span className="chip on">All 3 stored</span>
            <span className="chip part">Partly</span>
            <span className="chip">Not yet</span>
            <button type="button" className="btn sm" onClick={loadCoverage}>
              Reload
            </button>
          </div>
        </div>

        <div className="cov-chips">
          {COUNTRIES.map((x) => {
            const n = ["countries", "origin", "dest"].filter((k) => has(k, x.code)).length;
            return (
              <button
                key={x.code}
                type="button"
                className={`chip${n === 3 ? " on" : n ? " part" : ""}`}
                title={`${n}/3 records stored`}
                onClick={() => openCountry(x.code)}
              >
                <FlagImg code={x.code} /> {x.name}
              </button>
            );
          })}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>
          Click a country to open it as the investment destination.
        </p>
      </div>

      <div className="card">
        <div className="card-h">
          <h2>Data editor (sandbox)</h2>
          {c && (
            <div className="row">
              <select
                aria-label="Choose loaded country to edit"
                value={ec}
                onChange={(e) => setEditorCountry(e.target.value)}
                style={{ width: "auto" }}
              >
                {loaded.map((k) => (
                  <option key={k} value={k}>
                    {cname(k)}
                  </option>
                ))}
              </select>
              <button type="button" className="btn sm" onClick={resetSandboxCountry}>
                Reset
              </button>
            </div>
          )}
        </div>

        {!c ? (
          <p className="muted">
            Open a researched country first (e.g. United States, India, UAE, Singapore) — loaded
            countries appear here for live editing.
          </p>
        ) : (
          <>
            <p className="small muted">
              Edits apply to this browser session only and update the results instantly.{" "}
              {edited.size > 0 && (
                <b style={{ color: "var(--demo)" }}>{edited.size} change(s).</b>
              )}
            </p>
            <div className="tbl-wrap" style={{ marginBottom: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Area</th>
                    <th scope="col" className="r">Price</th>
                    <th scope="col" className="r">
                      Rent / {c.rentFrequency === "weekly" ? "wk" : "mo"}
                    </th>
                    <th scope="col" className="r">Running costs / yr</th>
                    <th scope="col" className="r">Yield</th>
                    <th scope="col" className="r">Net</th>
                  </tr>
                </thead>
                <tbody>
                  {c.property.areas.map((x) => {
                    const y = rowYields(x);
                    return (
                      <tr key={x.id}>
                        <td>
                          {x.area}, {x.city}
                          <div className="small muted">{TYPES[x.type]}</div>
                        </td>
                        {["price", "rent", "expenses"].map((f) => (
                          <td key={f} className="r">
                            <input
                              className={`edit-in num${isEdited(`${x.id}.${f}`)}`}
                              type="number"
                              min="0"
                              value={x[f] ?? ""}
                              placeholder="missing"
                              aria-label={`${f} ${x.area}`}
                              onChange={(e) => {
                                const n = num(e.target.value);
                                editSandboxValue("property", {
                                  id: x.id,
                                  field: f,
                                  val: n === null || Number.isNaN(n) ? null : n,
                                });
                              }}
                            />
                          </td>
                        ))}
                        <td className="r num">{y.errors.length ? "—" : pct(y.gross, 2)}</td>
                        <td className="r num">{y.net !== null ? pct(y.net, 2) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="tbl-wrap">
              <table>
                <tbody>
                  <tr>
                    <td>{c.policyRate.name}</td>
                    <td className="r">
                      <input
                        className={`edit-in num${isEdited(`${ec}.policy`)}`}
                        type="number"
                        step="0.05"
                        aria-label={c.policyRate.name}
                        value={c.policyRate.rate ?? ""}
                        onChange={(e) => {
                          const n = num(e.target.value);
                          editSandboxValue("policy", {
                            val: n === null || Number.isNaN(n) ? null : n,
                          });
                        }}
                      />
                    </td>
                  </tr>
                  {["mortgageRates", "depositRates"].map((g) =>
                    c[g].map((x, i) => (
                      <tr key={`${g}-${i}`}>
                        <td>
                          {x.label} ({x.term})
                        </td>
                        <td className="r">
                          <input
                            className={`edit-in num${isEdited(`${ec}.${g}${i}`)}`}
                            type="number"
                            step="0.05"
                            aria-label={x.label}
                            value={x.rate ?? ""}
                            onChange={(e) => {
                              const n = num(e.target.value);
                              editSandboxValue(g, {
                                idx: i,
                                val: n === null || Number.isNaN(n) ? null : n,
                              });
                            }}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="row" style={{ marginTop: 12 }}>
              <button type="button" className="btn primary" onClick={viewEditedResults}>
                See it in the results →
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
