import React, { useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { TYPES } from "../../data/glossary";
import { cname, money, num, pct, rowYields } from "../../utils/formatters";
import { assessAll, fxRate, getHomeCurrency } from "../../utils/ruleEngine";
import { StatusBadge } from "../common/StatusBadge";
import { Tip } from "../common/Tip";

function KindTag({ kind }) {
  const cls = kind === "sale" ? "sale" : kind === "asking" ? "t-ask" : "";
  const label =
    kind === "sale" ? "Sold-price average" : kind === "asking" ? "Asking price" : "Estimate";
  return <span className={`tag ${cls}`}>{label}</span>;
}

export function TabProperty() {
  const {
    profile,
    docs,
    anyLoading,
    propState,
    setPropState,
    setCalcState,
    setTab,
    showToast,
  } = useApp();

  const c = docs[`countries/${profile.dest}`]?.data;
  const cur = c?.currency?.code || "";

  useEffect(() => {
    if (!c) return;
    if (propState.budget === "" && profile.budget && !propState.cleared) {
      const r = fxRate(getHomeCurrency(profile, docs), cur, profile, docs);
      if (r) {
        setPropState((s) => ({
          ...s,
          budget: String(Math.round(num(profile.budget) * r)),
        }));
      }
    }
  }, [c, cur, docs, profile, propState.budget, propState.cleared, setPropState]);

  if (!c) {
    return (
      <div className="card pending-box">
        {anyLoading ? <span className="spin big" /> : <span className="badge s-unv">Not yet researched</span>}
        <h2 style={{ marginTop: 12 }}>
          {anyLoading ? "Loading property prices…" : "We don't have property prices yet"}
        </h2>
      </div>
    );
  }

  const allRows = c.property.areas;
  if (!allRows.length) {
    return (
      <div className="card">
        <div className="notice pending">
          No property data for {c.name}. {c.caveats[0] || ""}
        </div>
      </div>
    );
  }

  const areas = [...new Set(allRows.map((x) => `${x.area}|${x.city}`))];
  const el = assessAll(profile, docs, anyLoading).property;

  const b = num(propState.budget);
  const big = 1e15;
  const filtered = allRows
    .filter((x) => propState.area === "all" || `${x.area}|${x.city}` === propState.area)
    .filter((x) => propState.type === "all" || x.type === propState.type)
    .filter((x) => b === null || Number.isNaN(b) || x.price === null || x.price <= b)
    .sort(
      {
        "price-asc": (a, b2) => (a.price ?? big) - (b2.price ?? big),
        "price-desc": (a, b2) => (b2.price ?? -1) - (a.price ?? -1),
        "gross-desc": (a, b2) =>
          (rowYields(b2).gross ?? -big) - (rowYields(a).gross ?? -big),
        "net-desc": (a, b2) => (rowYields(b2).net ?? -big) - (rowYields(a).net ?? -big),
      }[propState.sort]
    );

  const ys = allRows.map(rowYields);
  const hasRent = allRows.some((x) => x.rent != null);
  const hasG = ys.some((y) => y.gross != null);
  const hasN = ys.some((y) => y.net != null);
  const cols = ["auto", "1.6fr", "1fr", hasRent && "1fr", hasG && ".8fr", hasN && ".8fr"]
    .filter(Boolean)
    .join(" ");
  const gaps = !hasRent || !hasN || allRows.some((x) => x.price == null || x.rent == null);
  const per = c.rentFrequency === "weekly" ? "week" : "month";
  const hc = getHomeCurrency(profile, docs);
  const toHomeRate = fxRate(cur, hc, profile, docs);

  const renderPriceCell = (x) => {
    if (x.ppm2 != null) {
      return (
        <>
          <div className="num ppm2">
            {money(x.ppm2, cur)}
            <span className="small muted"> / m²</span>
          </div>
          {x.price != null && (
            <div className="small muted">
              ≈ {money(x.price, cur)} for ~{Math.round(x.size || x.price / x.ppm2)} m² (estimate)
            </div>
          )}
        </>
      );
    }
    return (
      <div className="num">
        {x.price != null ? (
          <>
            {money(x.price, cur)}
            {hc && hc !== cur && toHomeRate ? (
              <span className="conv">≈ {money(x.price * toHomeRate, hc)}</span>
            ) : null}
          </>
        ) : (
          <span className="small muted">—</span>
        )}
      </div>
    );
  };

  const toggleCompare = (id) => {
    setPropState((s) => {
      const next = [...s.compare];
      if (next.includes(id)) next.splice(next.indexOf(id), 1);
      else {
        next.push(id);
        if (next.length > 2) next.shift();
      }
      return { ...s, compare: next };
    });
  };

  const loadIntoCalc = (x) => {
    setCalcState({
      country: profile.dest,
      src: x.id,
      price: x.price ?? "",
      rent: x.rent ?? "",
      freq: x.rentFreq,
      vacancy: x.vacancy ?? "",
      expenses: x.expenses ?? "",
      acq: x.acq ?? "",
    });
    setTab("calculator");
    showToast(`Loaded ${x.area}`);
  };

  const compareItems = propState.compare
    .map((id) => allRows.find((x) => x.id === id))
    .filter(Boolean);

  return (
    <>
      {el.overall !== "Available" && (
        <div className={`notice ${el.overall === "Restricted" ? "err" : "warn"}`}>
          For you, buying property here is: <StatusBadge status={el.overall} />. Prices are shown
          for research.
        </div>
      )}

      <div className="card">
        <div className="card-h">
          <h2>Property prices in {cname(profile.dest)}</h2>
        </div>
        {c.property.foreignOwnership && (
          <p className="small muted">Foreign buyers: {c.property.foreignOwnership}</p>
        )}

        <div className="grid g4">
          <div className="field">
            <label className="f" htmlFor="pf-area">
              Area
            </label>
            <select
              id="pf-area"
              value={propState.area}
              onChange={(e) => setPropState((s) => ({ ...s, area: e.target.value }))}
            >
              <option value="all">All areas</option>
              {areas.map((a) => {
                const [ar, ci] = a.split("|");
                return (
                  <option key={a} value={a}>
                    {ar}
                    {ci ? `, ${ci}` : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="field">
            <label className="f" htmlFor="pf-type">
              Type
            </label>
            <select
              id="pf-type"
              value={propState.type}
              onChange={(e) => setPropState((s) => ({ ...s, type: e.target.value }))}
            >
              <option value="all">All types</option>
              {Object.entries(TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="f" htmlFor="pf-budget">
              Max price ({cur})
            </label>
            <input
              id="pf-budget"
              type="number"
              min="0"
              value={propState.budget}
              onChange={(e) =>
                setPropState((s) => ({ ...s, budget: e.target.value, cleared: true }))
              }
              placeholder="Any price"
            />
          </div>

          <div className="field">
            <label className="f" htmlFor="pf-sort">
              Sort by
            </label>
            <select
              id="pf-sort"
              value={propState.sort}
              onChange={(e) => setPropState((s) => ({ ...s, sort: e.target.value }))}
            >
              <option value="price-asc">Cheapest first</option>
              <option value="price-desc">Most expensive first</option>
              <option value="gross-desc">Best gross yield</option>
              {hasN && <option value="net-desc">Best net yield</option>}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="notice pending">
            Nothing matches.{" "}
            {propState.budget && (
              <button
                type="button"
                className="btn sm"
                onClick={() => setPropState((s) => ({ ...s, budget: "", cleared: true }))}
              >
                Remove price limit
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="small muted" style={{ margin: "4px 0 8px" }}>
              Tap an area to try it in the calculator. Tick two to compare.
            </p>
            <div className="area-head" style={{ "--acols": cols }}>
              <span style={{ width: 18 }} />
              <span>Area</span>
              <span>Price</span>
              {hasRent && <span>Rent</span>}
              {hasG && (
                <span>
                  Gross yield <Tip term="gross yield" />
                </span>
              )}
              {hasN && (
                <span>
                  Net <Tip term="net yield" />
                </span>
              )}
            </div>

            <div className="area-list" style={{ "--acols": cols }}>
              {filtered.map((x) => {
                const y = rowYields(x);
                const on = propState.compare.includes(x.id);
                return (
                  <div
                    key={x.id}
                    className={`area${on || propState.highlight === x.id ? " on" : ""}`}
                    onClick={() => loadIntoCalc(x)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.target === e.currentTarget) loadIntoCalc(x);
                    }}
                    tabIndex={0}
                    role="button"
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      aria-label={`Compare ${x.area}`}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleCompare(x.id)}
                    />
                    <div>
                      <b>{x.area}</b>
                      {x.city ? `, ${x.city}` : ""}
                      <div className="small muted">{TYPES[x.type]}</div>
                    </div>
                    <div>
                      <span className="lbl">{x.ppm2 != null ? "Price per m²" : "Price"}</span>
                      {renderPriceCell(x)}
                      <KindTag kind={x.priceKind} />
                    </div>
                    {hasRent && (
                      <div>
                        <span className="lbl">Rent</span>
                        <div className="num">
                          {x.rent != null ? (
                            <>
                              {money(x.rent, cur)}
                              <span className="small muted"> / {per}</span>
                            </>
                          ) : (
                            <span className="small muted">—</span>
                          )}
                        </div>
                      </div>
                    )}
                    {hasG && (
                      <div>
                        <span className="lbl">Gross yield</span>
                        <div className="num">
                          <b>{y.gross != null ? pct(y.gross) : "—"}</b>
                        </div>
                      </div>
                    )}
                    {hasN && (
                      <div>
                        <span className="lbl">Net</span>
                        <div className="num">
                          {y.net !== null ? (
                            pct(y.net)
                          ) : (
                            <span className="small muted">—</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {hasG && !hasN && (
              <p className="partial">
                Yields are gross (rent ÷ price). Net yield needs empty-time and running-cost
                figures, which aren't confirmed for {c.name} yet — add your own in the Calculator.
              </p>
            )}
            {gaps && (
              <p className="partial">Some figures not yet confirmed from official sources.</p>
            )}
          </>
        )}
      </div>

      {compareItems.length === 1 && (
        <div className="notice info">Pick one more area to compare.</div>
      )}

      {compareItems.length === 2 && (() => {
        const [a, bItem] = compareItems;
        const ya = rowYields(a);
        const yb = rowYields(bItem);
        const pUnit = c.rentFrequency === "weekly" ? "wk" : "mo";
        const win = (va, vb, hi) => [
          va != null && vb != null && (hi ? va > vb : va < vb) ? "win" : "",
          va != null && vb != null && (hi ? vb > va : vb < va) ? "win" : "",
        ];
        const cmpRow = (lab, fa, fb, va, vb, hi) => {
          const w = hi === undefined ? ["", ""] : win(va, vb, hi);
          return (
            <React.Fragment key={lab}>
              <div className="lab">{lab}</div>
              <div className={w[0]}>{fa}</div>
              <div className={w[1]}>{fb}</div>
            </React.Fragment>
          );
        };
        return (
          <div className="card">
            <div className="card-h">
              <h3>Side by side</h3>
              <button
                type="button"
                className="btn sm"
                onClick={() => setPropState((s) => ({ ...s, compare: [] }))}
              >
                Clear
              </button>
            </div>
            <div className="cmp">
              {cmpRow(
                "Area",
                <>
                  <b>{a.area}</b>, {a.city}
                </>,
                <>
                  <b>{bItem.area}</b>, {bItem.city}
                </>
              )}
              {cmpRow("Type", TYPES[a.type], TYPES[bItem.type])}
              {cmpRow(
                "Price",
                a.price != null ? money(a.price, cur) : "—",
                bItem.price != null ? money(bItem.price, cur) : "—",
                a.price,
                bItem.price,
                false
              )}
              {(a.rent != null || bItem.rent != null) &&
                cmpRow(
                  "Rent",
                  a.rent != null ? `${money(a.rent, cur)}/${pUnit}` : "—",
                  bItem.rent != null ? `${money(bItem.rent, cur)}/${pUnit}` : "—"
                )}
              {(ya.gross != null || yb.gross != null) &&
                cmpRow(
                  "Gross yield",
                  ya.gross != null ? <b>{pct(ya.gross)}</b> : "—",
                  yb.gross != null ? <b>{pct(yb.gross)}</b> : "—",
                  ya.gross,
                  yb.gross,
                  true
                )}
              {(ya.net != null || yb.net != null) &&
                cmpRow(
                  "Net yield",
                  ya.net != null ? <b>{pct(ya.net)}</b> : "—",
                  yb.net != null ? <b>{pct(yb.net)}</b> : "—",
                  ya.net,
                  yb.net,
                  true
                )}
              {(a.acq != null || bItem.acq != null) &&
                cmpRow(
                  "Buying costs",
                  a.acq != null ? money(a.acq, cur) : "—",
                  bItem.acq != null ? money(bItem.acq, cur) : "—"
                )}
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>
              Green = cheaper or better yield.
            </p>
          </div>
        );
      })()}
    </>
  );
}
