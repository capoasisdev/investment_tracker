import React, { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { COUNTRIES } from "../../data/countries";
import { WCOLS } from "../../data/glossary";
import { FlagImg } from "../common/FlagImg";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

const FILTERS = [
  { id: "all", label: "All countries" },
  { id: "cbr", label: "Policy rate researched" },
  { id: "lowDebt", label: "Debt under 60%" },
  { id: "highInfl", label: "Inflation > 10%" },
];

function formatCell(col, x) {
  if (!x) return <span className="faint">—</span>;
  const v = x.v;
  const old = x.y && x.y < 2023;
  const s =
    col.k === "gdp"
      ? Math.round(v).toLocaleString()
      : col.k === "pop"
      ? v >= 100
        ? Math.round(v).toLocaleString()
        : v.toFixed(v < 1 ? 2 : 1)
      : v.toFixed(col.dp);
  const cls =
    (col.sign && v < 0) || (col.bad && col.bad(v))
      ? "neg"
      : col.sign && v > 0 && col.k === "growth"
      ? "pos"
      : "";

  return (
    <span className={`${cls}${old ? " old" : ""}`} title={x.y ? `Data year: ${x.y}` : ""}>
      {s}
      {old ? <sup>’{String(x.y).slice(2)}</sup> : null}
    </span>
  );
}

export function WorldView() {
  const { worldState, setWorldState, loadWorld, openCountry } = useApp();
  const [filter, setFilter] = useState("all");
  const pageRef = useRef(null);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll("[data-world-reveal]"));
    if (!targets.length) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("is-in"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [Boolean(worldState.macro)]);

  useEffect(() => {
    if (!worldState.loaded && !worldState.loading) {
      loadWorld();
    }
  }, [loadWorld, worldState.loaded, worldState.loading]);

  const filterCounts = useMemo(() => {
    const macroRows = worldState.macro?.rows || {};
    let cbr = 0;
    let lowDebt = 0;
    let highInfl = 0;
    COUNTRIES.forEach((c) => {
      const r = macroRows[c.code] || {};
      if (worldState.cbr?.[c.code]?.v != null) cbr++;
      if (r.debt?.v != null && r.debt.v < 60) lowDebt++;
      if (r.infl?.v != null && r.infl.v > 10) highInfl++;
    });
    return {
      all: COUNTRIES.length,
      cbr,
      lowDebt,
      highInfl,
    };
  }, [worldState.macro, worldState.cbr]);

  const cbrCount = filterCounts.cbr;

  const rows = useMemo(() => {
    if (!worldState.macro) return [];
    const q = (worldState.q || "").toLowerCase().trim();
    const k = worldState.sort;
    const dir = worldState.dir;
    const list = COUNTRIES.filter((c) => !q || c.name.toLowerCase().includes(q))
      .map((c) => ({
        c,
        r: { ...(worldState.macro.rows[c.code] || {}), cbr: worldState.cbr[c.code] },
      }))
      .filter(({ r }) => {
        if (filter === "cbr") return r.cbr?.v != null;
        if (filter === "lowDebt") return r.debt?.v != null && r.debt.v < 60;
        if (filter === "highInfl") return r.infl?.v != null && r.infl.v > 10;
        return true;
      });
    list.sort((a, b) => {
      if (k === "name") return dir * collator.compare(a.c.name, b.c.name);
      const va = a.r[k]?.v;
      const vb = b.r[k]?.v;
      if (va == null && vb == null) return collator.compare(a.c.name, b.c.name);
      if (va == null) return 1;
      if (vb == null) return -1;
      return dir * (va - vb);
    });
    return list;
  }, [worldState, filter]);

  const toggleSort = (key) => {
    setWorldState((w) =>
      w.sort === key
        ? { ...w, dir: -w.dir }
        : { ...w, sort: key, dir: key === "name" ? 1 : -1 }
    );
  };

  const renderTh = (key, label, unit) => {
    const isSorted = worldState.sort === key;
    const ariaSort = isSorted
      ? worldState.dir > 0
        ? "ascending"
        : "descending"
      : undefined;
    return (
      <th
        key={key}
        scope="col"
        className={`${key === "name" ? "" : "r"}${isSorted ? " is-sorted" : ""}`}
        aria-sort={ariaSort}
      >
        <button
          type="button"
          className="world-sort-btn"
          aria-description="Sortable"
          onClick={() => toggleSort(key)}
        >
          <span className="world-sort-lbl">
            <span>{label}</span>
            {unit ? <span className="world-sort-u">{unit}</span> : null}
          </span>
          {isSorted && (
            <svg
              className="world-sort-arr"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {worldState.dir > 0 ? (
                <path d="M18 15l-6-6-6 6" />
              ) : (
                <path d="M6 9l6 6 6-6" />
              )}
            </svg>
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="world-page world-anim" ref={pageRef}>
      <section className="world-hero">
        <div className="world-glass-sheen" aria-hidden="true" />
        <div className="world-in">
          <div className="world-hero-grid">
            <div className="world-hero-copy">
              <h1 id="main-content" tabIndex={-1} className="world-title">
                <span className="world-title-in">World overview</span>
              </h1>
              <p className="world-hero-sub">
                Compare macroeconomic figures across {COUNTRIES.length} countries. Click any column
                to sort or any row to open its full guide.
              </p>
            </div>

            <div className="world-stats" aria-label="Dataset summary">
              <div className="world-stat">
                <span className="world-stat-k">Countries</span>
                <span className="world-stat-v num">{COUNTRIES.length}</span>
              </div>
              <div className="world-stat">
                <span className="world-stat-k">Policy rates</span>
                <span className="world-stat-v num">{cbrCount}</span>
              </div>
              {worldState.macro?.fetched && (
                <div className="world-stat">
                  <span className="world-stat-k">Snapshot</span>
                  <span className="world-stat-v num">{worldState.macro.fetched}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="world-table-band">
        <div className="world-in">
          {!worldState.macro ? (
            <div className="world-loading">
              {worldState.loading ? (
                <>
                  <span className="spin big" />
                  <h2>Loading world data…</h2>
                </>
              ) : (
                <h2>World data isn't available yet</h2>
              )}
            </div>
          ) : (
            <>
              <div className="world-toolbar">
                <div className="world-search-wrap">
                  <svg
                    className="world-search-ico"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="M21 21l-4.3-4.3" />
                  </svg>
                  <input
                    id="world-search"
                    name="worldSearch"
                    className="world-search-input"
                    type="search"
                    placeholder="Find a country…"
                    value={worldState.q}
                    onChange={(e) => setWorldState((w) => ({ ...w, q: e.target.value }))}
                    aria-label="Find a country"
                  />
                  {worldState.q && (
                    <button
                      type="button"
                      className="world-search-clear"
                      aria-label="Clear search"
                      onClick={() => setWorldState((w) => ({ ...w, q: "" }))}
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="world-filters" role="tablist" aria-label="Quick filters">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      className={`world-filt-btn${filter === f.id ? " is-on" : ""}`}
                      aria-selected={filter === f.id}
                      onClick={() => setFilter(f.id)}
                    >
                      <span>{f.label}</span>
                      <span className="world-filt-n num">{filterCounts[f.id]}</span>
                    </button>
                  ))}
                </div>

                <span className="world-count num">
                  {rows.length} of {COUNTRIES.length}
                </span>
              </div>

              <div className="world-card">
                <div
                  className="world-table-wrap"
                  role="region"
                  aria-labelledby="world-table-caption"
                  tabIndex={0}
                >
                  <table className="world-table">
                    <caption id="world-table-caption" className="visually-hidden">
                      Global macroeconomic overview across countries
                    </caption>
                    <thead>
                      <tr>
                        {renderTh("name", "Country", "")}
                        {WCOLS.map((c) => renderTh(c.k, c.label, c.unit))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan={WCOLS.length + 1} className="world-empty">
                            No country matches that filter.
                          </td>
                        </tr>
                      ) : (
                        rows.map(({ c, r }) => (
                          <tr
                            key={c.code}
                            onClick={() => openCountry(c.code)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.target === e.currentTarget) {
                                openCountry(c.code);
                              }
                            }}
                            tabIndex={0}
                            title={`Explore investing in ${c.name}`}
                          >
                            <td className="world-country">
                              <span className="world-cname-wrap">
                                <FlagImg code={c.code} />
                                <span>{c.name}</span>
                              </span>
                            </td>
                            {WCOLS.map((col) => (
                              <td key={col.k} className="r num">
                                {formatCell(col, r[col.k])}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {worldState.macro && (
        <section className="world-info-band" data-world-reveal="info">
          <div className="world-in">
            <div className="world-meta-grid">
              <div>
                <h2 className="world-info-h">How to read the table</h2>
                <p className="world-info-p">
                  Red values mark contractions or high stress (shrinking GDP, fiscal deficit,
                  inflation or joblessness above 10%, government debt above 100% of GDP). Small
                  grey year tags like <span className="old">5.2<sup>’19</sup></span> show the latest
                  published figure when newer data isn't available.
                </p>
                <div className="world-legend" aria-hidden="true">
                  <span>
                    <i className="world-sw is-neg" /> Negative / high stress
                  </span>
                  <span>
                    <i className="world-sw is-pos" /> Positive GDP growth
                  </span>
                  <span>
                    <i className="world-sw is-old" /> Data prior to 2023
                  </span>
                </div>
              </div>

              <div>
                <h2 className="world-info-h">Sources</h2>
                <p className="world-info-p">
                  Macroeconomic series from {worldState.macro.source} (snapshot{" "}
                  {worldState.macro.fetched}) —{" "}
                  <a href="https://data.worldbank.org" target="_blank" rel="noopener noreferrer">
                    data.worldbank.org
                  </a>{" "}
                  (CC BY 4.0). Central bank policy rates come from this app's country research and
                  fill in as additional countries are researched.
                </p>
              </div>
            </div>

            <h2 className="world-info-h">Indicator glossary</h2>
            <div className="world-glossary-grid">
              {WCOLS.map((c) => (
                <div key={c.k} className="world-gl-item">
                  <span className="world-gl-k">
                    {c.label}
                    {c.unit && <small>{c.unit}</small>}
                  </span>
                  <span className="world-gl-v">{c.tip}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
