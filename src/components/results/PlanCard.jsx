import React from "react";
import { useApp } from "../../context/AppContext";
import { CURRENCY_CHOICES, ERP_SRC } from "../../data/countries";
import { BUCKET, RISK_MIX, STATUS, TYPES } from "../../data/glossary";
import { money, pct } from "../../utils/formatters";
import { getHomeCurrency, planData } from "../../utils/ruleEngine";

const STATUS_TONE = {
  "s-ok": "is-ok",
  "s-cond": "is-cond",
  "s-appr": "is-appr",
  "s-rest": "is-rest",
  "s-unv": "is-unv",
};

function shortRetLabel(lbl) {
  if (!lbl) return "";
  if (lbl.startsWith("projection:")) {
    const m = lbl.match(/equity risk premium ([0-9.]+%)/i);
    return m ? `Bond yield + ${m[1]} ERP` : "Bond + equity risk premium";
  }
  return lbl.charAt(0).toUpperCase() + lbl.slice(1);
}

function InlineStatus({ status }) {
  const meta = STATUS[status];
  const cls = STATUS_TONE[meta?.c] || "is-unv";
  return (
    <span className={`pl-status ${cls}`}>
      <i aria-hidden="true" />
      <span>{meta?.plain || status}</span>
    </span>
  );
}

export function PlanCard() {
  const { profile, updateProfile, docs, anyLoading, resetProp } = useApp();
  const C = docs[`countries/${profile.dest}`]?.data;
  if (!C) return null;

  const hcDefault = getHomeCurrency(profile, docs);
  const d = planData(profile, docs, anyLoading);
  const activeRisk = profile.risk || "balanced";

  const renderPlanBody = () => {
    if (!d || d.amt === null) {
      return (
        <p className="pl-empty">
          Enter an amount above to see an illustrative breakdown for {C.name}.
        </p>
      );
    }
    const { dc, hc, rows } = d;
    const both2 = (h, l) => (
      <span className="pl-amt-stack">
        <span className="pl-amt-main">{money(h, hc)}</span>
        {l != null && hc !== dc && (
          <span className="pl-amt-conv">≈ {money(l, dc)}</span>
        )}
      </span>
    );
    const cmp = d.compare.map((c) => ({
      k: c.k,
      v: c.estRet,
      miss: c.missingPct,
      gain: c.gain,
    }));
    const cs = cmp.find((c) => c.k === "safe");
    const cg = cmp.find((c) => c.k === "growth");
    const odd =
      cs && cg && cs.v != null && cg.v != null && !cs.miss && !cg.miss && cg.v < cs.v;

    return (
      <>
        <div className="pl-summary">
          <div className="pl-stat">
            <span className="pl-stat-k">Investment</span>
            <span className="pl-stat-v num">{money(d.amt, hc)}</span>
            <span className="pl-stat-s">
              {d.local != null && hc !== dc
                ? `≈ ${money(d.local, dc)} in ${dc}`
                : `${dc} local currency`}
            </span>
          </div>
          <div className="pl-stat">
            <span className="pl-stat-k">Approach</span>
            <span className="pl-stat-v">{RISK_MIX[activeRisk].label}</span>
            <span className="pl-stat-s">{RISK_MIX[activeRisk].desc}</span>
          </div>
          <div className="pl-stat">
            <span className="pl-stat-k">Projected return</span>
            <span className="pl-stat-v num is-em">
              {d.estRet != null ? pct(d.estRet, 2) : "—"}
            </span>
            <span className="pl-stat-s">
              {d.missingPct > 0
                ? `Covers ${100 - d.missingPct}% of allocation`
                : "Weighted avg. per year"}
            </span>
          </div>
          <div className="pl-stat">
            <span className="pl-stat-k">Projected gain</span>
            <span className="pl-stat-v num">
              {d.gain != null ? `${money(d.gain, hc)}` : "—"}
            </span>
            <span className="pl-stat-s">
              {d.value5 != null
                ? `≈ ${money(d.value5, hc)} after 5 yrs`
                : "Before tax & inflation"}
            </span>
          </div>
        </div>

        {rows.length > 0 ? (
          <div className="pl-block">
            <div className="pl-block-head">
              <div>
                <span className="pl-eyebrow">Idea A</span>
                <h3 className="pl-h">Spread it out</h3>
              </div>
              <div className="pl-legend" aria-hidden="true">
                {rows.map((x) => (
                  <span key={x.k} className="pl-leg-item">
                    <i className={`pl-c-${x.k}`} />
                    <span>{BUCKET[x.k].name.split(" ")[0]}</span>
                    <b>{x.pct}%</b>
                  </span>
                ))}
              </div>
            </div>

            <div className="pl-bar" aria-hidden="true">
              {rows.map((x) => (
                <span
                  key={x.k}
                  className={`pl-c-${x.k}`}
                  style={{ width: `${x.pct}%` }}
                  title={`${BUCKET[x.k].name} ${x.pct}%`}
                />
              ))}
            </div>

            <div className="pl-table">
              <div className="pl-thead" aria-hidden="true">
                <span>Allocation</span>
                <span className="r">Share</span>
                <span className="r">Amount</span>
                <span className="r">Projected return</span>
                <span className="r">Gain / yr</span>
              </div>

              <div className="pl-tbody">
                {rows.map((x) => (
                  <div key={x.k} className="pl-trow">
                    <div className="pl-col-name">
                      <div className="pl-name-top">
                        <i className={`pl-dot pl-c-${x.k}`} aria-hidden="true" />
                        <span className="pl-bname">{BUCKET[x.k].name}</span>
                      </div>
                      <div className="pl-name-sub">
                        <span className="pl-ex">e.g. {x.label}</span>
                        <span className="pl-sep" aria-hidden="true">·</span>
                        <InlineStatus status={x.status} />
                      </div>
                    </div>

                    <div className="pl-col-share r num">{x.pct}%</div>

                    <div className="pl-col-amt r num">{both2(x.home, x.local)}</div>

                    <div className="pl-col-ret r num">
                      {x.retUsed != null ? (
                        <>
                          <span className="pl-ret-v">{pct(x.retUsed, 2)}</span>
                          <span className="pl-ret-s">
                            {shortRetLabel(x.retLabel)}
                            {x.past != null ? ` · 5-yr ${pct(x.past, 1)}` : ""}
                          </span>
                          {x.highRisk && (
                            <span className="pl-ret-warn">High country risk</span>
                          )}
                        </>
                      ) : (
                        <span className="na">Data not available</span>
                      )}
                    </div>

                    <div className="pl-col-gain r num">
                      {x.gainHome != null ? (
                        <span className="pl-gain-v">{money(x.gainHome, hc)}</span>
                      ) : (
                        <span className="na">—</span>
                      )}
                    </div>
                  </div>
                ))}

                <div className="pl-trow pl-total">
                  <div className="pl-col-name">
                    <span className="pl-bname">Total</span>
                    {d.missingPct > 0 && (
                      <div className="pl-name-sub">
                        <span className="pl-ex">
                          Return covers {100 - d.missingPct}% of the money
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pl-col-share r num">100%</div>
                  <div className="pl-col-amt r num">
                    <span className="pl-amt-main">{money(d.amt, hc)}</span>
                  </div>
                  <div className="pl-col-ret r num">
                    {d.estRet != null ? (
                      <span className="pl-ret-v is-em">{pct(d.estRet, 2)}</span>
                    ) : (
                      <span className="na">Data not available</span>
                    )}
                  </div>
                  <div className="pl-col-gain r num">
                    <span className="pl-gain-v">{money(d.gain, hc)} / yr</span>
                    {d.value5 != null && (
                      <span className="pl-ret-s">≈ {money(d.value5, hc)} in 5 yrs</span>
                    )}
                  </div>
                </div>
                <div className="pl-tfoot" role="group" aria-label="Compare approaches">
                  <span className="pl-cmp-lbl">Compare approaches</span>
                  <div className="pl-cmp-list">
                    {cmp.map((c) => {
                      const isOn = c.k === activeRisk;
                      return (
                        <button
                          key={c.k}
                          type="button"
                          className={`pl-cmp-item${isOn ? " is-on" : ""}`}
                          onClick={() => updateProfile({ risk: c.k })}
                        >
                          <span className="pl-cmp-k">{RISK_MIX[c.k].label}</span>
                          <b className="num">{c.v != null ? pct(c.v, 2) : "—"}</b>
                          {c.gain != null && c.v != null && !c.miss && (
                            <span className="pl-cmp-g num">{money(c.gain, hc)}/yr</span>
                          )}
                          {c.miss ? <span className="pl-cmp-g">{c.miss}% no data</span> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {d.missingPct > 0 && (
              <p className="pl-note">
                <b>Data not available</b> for {d.missingPct}% of this plan (
                {rows
                  .filter((x) => x.retUsed == null)
                  .map((x) => BUCKET[x.k].name)
                  .join(", ")}
                ), so the total return leaves it out instead of counting it as zero.
              </p>
            )}

            {odd && (
              <p className="pl-note">
                Growth projects lower than Safe here because {C.name}'s deposits pay more than
                its government bonds plus the market risk premium — unusual, and worth checking
                with a bank.
              </p>
            )}

            <p className="pl-note">
              Projected return, in {dc} before tax and inflation: deposits and bonds use today's
              rate; share and property funds use the standard estimate of {C.name}'s government
              bond yield plus its equity risk premium (
              <a href={ERP_SRC.url} target="_blank" rel="noopener noreferrer">
                {ERP_SRC.label}
              </a>
              ). Funds can lose money in any year; this is a long-run average, not a promise.
              {d.dropped.length > 0 ? ` Left out: ${d.dropped.join(", ")}.` : ""}
            </p>
          </div>
        ) : (
          <div className="notice err" style={{ marginTop: 18 }}>
            None of the usual investments are open to you here based on the rules for your profile.
          </div>
        )}

        {d.propSt === "Restricted" ? (
          <div className="pl-block">
            <div className="pl-block-head">
              <div>
                <span className="pl-eyebrow">Idea B</span>
                <h3 className="pl-h">Property</h3>
              </div>
            </div>
            <div className="pl-prop-card">
              <p className="pl-prop-text" style={{ marginTop: 0 }}>
                Buying property here isn't allowed for your profile, so property funds (REITs)
                above are the way to get property income.
              </p>
            </div>
          </div>
        ) : d.affordable.length > 0 ? (
          <div className="pl-block">
            <div className="pl-block-head">
              <div>
                <span className="pl-eyebrow">Idea B</span>
                <h3 className="pl-h">Property</h3>
              </div>
              {d.affordable.length > 1 && (
                <span className="pl-prop-sub" style={{ margin: 0 }}>
                  {d.affordable.length - 1} more sample area
                  {d.affordable.length > 2 ? "s" : ""} fit — see the Property tab
                </span>
              )}
            </div>
            {(() => {
              const a = d.affordable[0];
              const y = a.y.net ?? a.y.gross;
              const rest = d.local - a.total;
              return (
                <div className="pl-prop-card pl-prop-grid">
                  <div className="pl-prop-info">
                    <div className="pl-prop-title" style={{ marginTop: 0 }}>
                      <span>
                        Buy a rental {TYPES[a.type].toLowerCase()} in {a.area}, {a.city}
                      </span>
                      <InlineStatus status={a.st} />
                    </div>
                    <p className="pl-prop-text">
                      {money(a.price, dc)} +{" "}
                      {a.acqKnown
                        ? `about ${money(a.acq, dc)} buying costs`
                        : "buying costs (not confirmed)"}{" "}
                      ·{" "}
                      {a.rent != null
                        ? `rent ${money(a.rent, dc)}/${
                            a.rentFreq === "weekly" ? "week" : "month"
                          }`
                        : "rent not confirmed"}
                    </p>
                    {rest > 0 && (
                      <p className="pl-prop-sub">
                        Leftover ≈ {money(rest, dc)}
                        {a.acqKnown ? "" : " before buying costs"} could go into a savings deposit
                        as a safety buffer.
                      </p>
                    )}
                  </div>
                  <div className="pl-prop-metric">
                    {y != null ? (
                      <>
                        <b className="num">{pct(y, 1)}</b>
                        <span>{a.y.net != null ? "Est. net yield" : "Gross yield"}</span>
                        {d.rate && (
                          <small className="num">
                            ≈ {money(((a.total * y) / 100) * (1 / d.rate), hc)} / yr
                          </small>
                        )}
                      </>
                    ) : (
                      <span className="pl-prop-sub">Yield not confirmed</span>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : d.cheapest && d.local != null ? (
          (() => {
            const coverPct = Math.round((d.local / d.cheapest.total) * 100);
            const barPct = Math.max(0, Math.min(100, coverPct));
            return (
              <div className="pl-block">
                <div className="pl-block-head">
                  <div>
                    <span className="pl-eyebrow">Idea B</span>
                    <h3 className="pl-h">Property</h3>
                  </div>
                </div>
                <div className="pl-prop-card pl-prop-grid is-short">
                  <div className="pl-prop-info">
                    <div className="pl-prop-title" style={{ marginTop: 0 }}>
                      <span>
                        Cheapest sample property: {d.cheapest.area}
                      </span>
                      <span className="pl-prop-price num">
                        {money(d.cheapest.total, dc)}{" "}
                        <small>
                          {d.cheapest.acqKnown
                            ? "incl. buying costs"
                            : "excl. buying costs"}
                        </small>
                      </span>
                    </div>
                    <div className="pl-prop-meta">
                      {C.loans.downPayment && (
                        <div>
                          <span className="pl-prop-mk">Typical deposit</span>
                          <span className="pl-prop-mv">{C.loans.downPayment}</span>
                        </div>
                      )}
                      <div>
                        <span className="pl-prop-mk">Start smaller</span>
                        <span className="pl-prop-mv">
                          Property funds (REITs) above require no down payment
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pl-prop-meter">
                    <div className="pl-meter-top">
                      <span className="pl-meter-lbl">Your amount covers</span>
                      <b className="num">{coverPct}%</b>
                    </div>
                    <div className="pl-meter-track" aria-hidden="true">
                      <span style={{ width: `${barPct}%` }} />
                    </div>
                    <div className="pl-meter-bot num">
                      <span>{money(d.local, dc)}</span>
                      <span>{money(d.cheapest.total, dc)}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        ) : null}
      </>
    );
  };

  return (
    <section className="plan-sec" id="plan" aria-labelledby="plan-heading">
      <div className="res-in">
        <div className="res-sec-head">
          <h2 id="plan-heading">Plan with your amount</h2>
          <span className="res-sec-meta">Illustrative ideas — not financial advice</span>
        </div>

        <div className="plan-controls">
          <div className="plan-ctl-amt">
            <label className="plan-lbl" htmlFor="plan-amt">
              Investment amount
            </label>
            <div className="plan-amt-group">
              <input
                id="plan-amt"
                name="planAmount"
                type="number"
                min="0"
                value={profile.budget}
                onChange={(e) => updateProfile({ budget: e.target.value })}
                placeholder="e.g. 50000"
              />
              <span className="plan-amt-sep" aria-hidden="true" />
              <select
                id="plan-cur"
                name="planCurrency"
                aria-label="Currency for investment amount"
                value={profile.homeCur}
                onChange={(e) => {
                  updateProfile({ homeCur: e.target.value });
                  resetProp();
                }}
              >
                <option value="AUTO">{hcDefault || "Home"}</option>
                {CURRENCY_CHOICES.filter((c) => c !== hcDefault).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="plan-ctl-risk">
            <span className="plan-lbl" id="plan-risk-lbl">
              Risk comfort
            </span>
            <div className="plan-risk-grid" role="radiogroup" aria-labelledby="plan-risk-lbl">
              {Object.entries(RISK_MIX).map(([k, v]) => {
                const active = activeRisk === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`plan-risk-opt${active ? " is-on" : ""}`}
                    onClick={() => updateProfile({ risk: k })}
                  >
                    <b>{v.label}</b>
                    <span>{v.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="plan-results">{renderPlanBody()}</div>

        <p className="plan-disclaimer">
          <b>Please read:</b> We are not a registered investment adviser or financial planner. These
          are illustrative ideas generated automatically from general market data and simple rules —
          not personal financial advice or a recommendation to buy anything. Figures are estimates
          that may be out of date, returns are not guaranteed and you can lose money. Please speak to
          a licensed adviser before investing.
        </p>
      </div>
    </section>
  );
}
