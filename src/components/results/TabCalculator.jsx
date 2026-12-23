import React, { useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { FREQ, TYPES } from "../../data/glossary";
import { money, num, pct, yields } from "../../utils/formatters";
import { fxRate, getDestCurrency, getHomeCurrency } from "../../utils/ruleEngine";
import { Tip } from "../common/Tip";

export function TabCalculator() {
  const { profile, docs, calcState, setCalcState, convState, setConvState } = useApp();
  const country = docs[`countries/${profile.dest}`]?.data;
  const first = country?.property?.areas?.[0];
  const dc = getDestCurrency(profile, docs) || "USD";
  const hc = getHomeCurrency(profile, docs) || "USD";

  useEffect(() => {
    if (!calcState || calcState.country !== profile.dest) {
      setCalcState(
        first
          ? {
              country: profile.dest,
              src: first.id,
              price: first.price ?? "",
              rent: first.rent ?? "",
              freq: first.rentFreq,
              vacancy: first.vacancy ?? "",
              expenses: first.expenses ?? "",
              acq: first.acq ?? "",
            }
          : {
              country: profile.dest,
              src: null,
              price: "",
              rent: "",
              freq: country?.rentFrequency || "monthly",
              vacancy: "",
              expenses: "",
              acq: "",
            }
      );
    }
    if (!convState || convState.country !== profile.dest) {
      setConvState({
        country: profile.dest,
        amount: "100000",
        from: hc,
        to: dc,
        rate: null,
      });
    }
  }, [calcState, convState, country, dc, first, hc, profile.dest, setCalcState, setConvState]);

  const c = calcState || {
    price: "",
    rent: "",
    freq: "monthly",
    vacancy: "",
    expenses: "",
    acq: "",
    src: "",
  };
  const v = convState || { amount: "100000", from: hc, to: dc, rate: null };

  const cur = country?.currency?.code || dc;
  const fx = docs["fx/latest"]?.data;
  const codes = [
    ...new Set(
      [
        hc,
        dc,
        "USD",
        "EUR",
        "GBP",
        "INR",
        "AED",
        "SGD",
        "JPY",
        "CNY",
        "AUD",
        "CAD",
        ...(fx ? Object.keys(fx.rates) : []),
      ].filter(Boolean)
    ),
  ];

  const y = yields(
    num(c.price),
    num(c.rent),
    c.freq,
    num(c.vacancy),
    num(c.expenses),
    num(c.acq)
  );
  const expNum = num(c.expenses);
  const toHomeRate = fxRate(cur, hc, profile, docs);

  const bothAmount = (val) => (
    <>
      {money(val, cur) ?? "—"}
      {val != null && hc && hc !== cur && toHomeRate ? (
        <span className="conv">≈ {money(val * toHomeRate, hc)}</span>
      ) : null}
    </>
  );

  const activeRate = v.rate !== null ? v.rate : fxRate(v.from, v.to, profile, docs) ?? "";
  const formattedRateInput =
    v.rate !== null
      ? v.rate
      : activeRate === ""
      ? ""
      : Number(activeRate).toPrecision(5).replace(/\.?0+$/, "");
  const convAmt = num(v.amount);
  const convRateNum = v.rate !== null ? v.rate : fxRate(v.from, v.to, profile, docs);

  return (
    <>
      <div className="grid g2">
        <div className="card">
          <div className="card-h">
            <h2>Rental income calculator</h2>
          </div>

          <div className="field">
            <label className="f" htmlFor="c-src">
              Start from an area
            </label>
            <select
              id="c-src"
              value={c.src || ""}
              onChange={(e) => {
                const x = country?.property.areas.find((r) => r.id === e.target.value);
                if (x) {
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
                } else {
                  setCalcState((prev) => ({ ...prev, src: null }));
                }
              }}
            >
              <option value="">— My own numbers —</option>
              {(country?.property.areas || []).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.area}, {x.city} · {TYPES[x.type]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid g2">
            <div className="field">
              <label className="f" htmlFor="c-price">
                Price {cur ? `(${cur})` : ""}
              </label>
              <input
                id="c-price"
                type="number"
                min="0"
                value={c.price}
                onChange={(e) => setCalcState((s) => ({ ...s, price: e.target.value }))}
              />
            </div>

            <div className="field">
              <label className="f" htmlFor="c-acq">
                Buying costs <Tip term="acquisition costs" />
              </label>
              <input
                id="c-acq"
                type="number"
                min="0"
                value={c.acq}
                onChange={(e) => setCalcState((s) => ({ ...s, acq: e.target.value }))}
              />
              <div className="hint">
                {country?.property.acquisitionCostNote || "Taxes and fees when you buy"}
              </div>
            </div>

            <div className="field">
              <label className="f" htmlFor="c-rent">
                Rent
              </label>
              <input
                id="c-rent"
                type="number"
                min="0"
                value={c.rent}
                onChange={(e) => setCalcState((s) => ({ ...s, rent: e.target.value }))}
              />
            </div>

            <div className="field">
              <label className="f" htmlFor="c-freq">
                Rent is paid
              </label>
              <select
                id="c-freq"
                value={c.freq}
                onChange={(e) => setCalcState((s) => ({ ...s, freq: e.target.value }))}
              >
                {Object.keys(FREQ).map((k) => (
                  <option key={k} value={k}>
                    {k === "annual" ? "Yearly" : k[0].toUpperCase() + k.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="f" htmlFor="c-vac">
                Empty time (%) <Tip term="vacancy" />
              </label>
              <input
                id="c-vac"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={c.vacancy}
                onChange={(e) => setCalcState((s) => ({ ...s, vacancy: e.target.value }))}
              />
              <div className="hint">5% ≈ 2–3 weeks a year</div>
            </div>

            <div className="field">
              <label className="f" htmlFor="c-exp">
                Yearly running costs
              </label>
              <input
                id="c-exp"
                type="number"
                min="0"
                value={c.expenses}
                onChange={(e) => setCalcState((s) => ({ ...s, expenses: e.target.value }))}
              />
              <div className="hint">Repairs, insurance, fees, local taxes</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <h2>Results</h2>
          </div>

          {y.errors.length > 0 ? (
            <div className="notice err">
              {y.errors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid g2" style={{ marginBottom: 10 }}>
                <div className="kpi">
                  <div className="k">
                    Gross yield <Tip term="gross yield" />
                  </div>
                  <div className="big-out num">{pct(y.gross, 2)}</div>
                </div>
                <div className="kpi">
                  <div className="k">
                    Net yield <Tip term="net yield" />
                  </div>
                  <div className="big-out num">{y.net !== null ? pct(y.net, 2) : "—"}</div>
                </div>
              </div>

              {y.netMsg && <div className="notice warn small">{y.netMsg}</div>}

              <div className="out-row">
                <span>Rent per year</span>
                <span className="v num">{bothAmount(y.annualRent)}</span>
              </div>
              <div className="out-row">
                <span>Lost to empty time</span>
                <span className="v num">
                  {y.vacancyLoss !== null ? `− ${money(y.vacancyLoss, cur)}` : "—"}
                </span>
              </div>
              <div className="out-row">
                <span>Running costs</span>
                <span className="v num">
                  {expNum !== null && !Number.isNaN(expNum)
                    ? `− ${money(expNum, cur)}`
                    : "—"}
                </span>
              </div>
              <div className="out-row">
                <span>
                  <b>You keep per year</b>
                </span>
                <span className="v num">
                  {y.noi != null ? bothAmount(y.noi) : "—"}
                </span>
              </div>
              {y.noi !== null && y.noi < 0 && (
                <div className="notice warn small" style={{ marginTop: 8 }}>
                  Costs are higher than the rent — you would lose money each year.
                </div>
              )}
            </>
          )}

          <details className="formula">
            <summary>How we calculate</summary>
            <b>Gross yield</b> = yearly rent ÷ price × 100
            <br />
            <b>Net yield</b> = (yearly rent − empty time − running costs) ÷ (price + buying
            costs) × 100. Before loan costs and income tax.
          </details>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <h2>Currency converter</h2>
          <span className="small muted">
            {fx?.date ? `Rates updated ${fx.date}` : "Approximate rates"}
          </span>
        </div>

        <div className="grid g4">
          <div className="field">
            <label className="f" htmlFor="x-amt">
              Amount
            </label>
            <input
              id="x-amt"
              type="number"
              min="0"
              value={v.amount}
              onChange={(e) => setConvState((s) => ({ ...s, amount: e.target.value }))}
            />
          </div>
          <div className="field">
            <label className="f" htmlFor="x-from">
              From
            </label>
            <select
              id="x-from"
              value={v.from}
              onChange={(e) =>
                setConvState((s) => ({ ...s, from: e.target.value, rate: null }))
              }
            >
              {codes.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="f" htmlFor="x-to">
              To
            </label>
            <select
              id="x-to"
              value={v.to}
              onChange={(e) =>
                setConvState((s) => ({ ...s, to: e.target.value, rate: null }))
              }
            >
              {codes.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="f" htmlFor="x-rate">
              Rate (1 {v.from} =)
            </label>
            <input
              id="x-rate"
              type="number"
              min="0"
              step="any"
              value={formattedRateInput}
              onChange={(e) => {
                const n = num(e.target.value);
                setConvState((s) => ({ ...s, rate: n === null ? "" : n }));
              }}
              placeholder="Enter a rate"
            />
          </div>
        </div>

        <div className="row">
          <div style={{ flex: 1 }}>
            {convAmt === null ? (
              <span className="muted">Enter an amount.</span>
            ) : Number.isNaN(convAmt) || convAmt < 0 ? (
              <span style={{ color: "var(--rest)" }}>Enter a valid amount.</span>
            ) : convRateNum === null || convRateNum === "" || Number.isNaN(convRateNum) ? (
              <span style={{ color: "var(--rest)" }}>
                No rate available for {v.from} → {v.to} yet. Type a rate to convert.
              </span>
            ) : convRateNum <= 0 ? (
              <span style={{ color: "var(--rest)" }}>The rate must be above zero.</span>
            ) : (
              <>
                <div style={{ fontSize: 22, fontWeight: 600 }} className="num">
                  {money(convAmt, v.from, 2)} = {money(convAmt * convRateNum, v.to, 2)}
                </div>
                <div className="small muted">
                  {v.rate !== null ? "Using your rate" : "Using the latest stored rate"}
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            className="btn sm"
            onClick={() =>
              setConvState((s) => ({
                ...s,
                from: s.to,
                to: s.from,
                rate: s.rate ? 1 / s.rate : null,
              }))
            }
          >
            ⇄ Swap
          </button>
          <button
            type="button"
            className="btn sm"
            onClick={() => setConvState((s) => ({ ...s, rate: null }))}
          >
            Use today's rate
          </button>
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>
          Banks add a margin and fees, so you'll usually get a little less.
        </p>
      </div>
    </>
  );
}
