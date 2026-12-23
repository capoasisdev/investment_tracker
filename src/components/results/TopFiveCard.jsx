import React from "react";
import { useApp } from "../../context/AppContext";
import { RISK, STATUS } from "../../data/glossary";
import { pct } from "../../utils/formatters";
import { topOptions } from "../../utils/ruleEngine";

const STATUS_TONE = {
  "s-ok": "is-ok",
  "s-cond": "is-cond",
  "s-appr": "is-appr",
  "s-rest": "is-rest",
  "s-unv": "is-unv",
};

const RISK_TONE = {
  low: "is-ok",
  med: "is-cond",
  high: "is-rest",
};

function shortLabel(mlabel) {
  if (!mlabel) return "";
  return mlabel
    .replace("average yearly return, past 5 years", "5-yr avg. annual return")
    .replace("estimated net rental yield", "Est. net rental yield")
    .replace("dividend yield", "Dividend yield")
    .replace("interest per year", "Annual interest");
}

export function TopFiveCard({ onOpenOption }) {
  const { profile, docs, anyLoading } = useApp();
  const C = docs[`countries/${profile.dest}`]?.data;
  if (!C) return null;

  const { list, blocked, unconfirmed, noYieldAreas } = topOptions(profile, docs, anyLoading);
  const infl = C.economy.inflation;

  return (
    <section className="top5-sec" aria-labelledby="top5-heading">
      <div className="res-in">
        <div className="res-sec-head">
          <h2 id="top5-heading">
            Top {list.length || 5} options for you in {C.name}
          </h2>
          <span className="res-sec-meta">Ranked by eligibility &amp; yearly return</span>
        </div>

        {list.length === 0 ? (
          <div className={`notice ${blocked ? "err" : "pending"}`}>
            {blocked
              ? `Based on the rules for your profile, most investments here aren't open to you. See "Where do you want to invest?" below for details.`
              : "Not enough data yet to rank options."}
          </div>
        ) : (
          <div className="t5-table">
            <div className="t5-head" aria-hidden="true">
              <span>Rank</span>
              <span>Investment</span>
              <span>Eligibility</span>
              <span>Risk</span>
              <span className="t5-h-right">Yearly return</span>
              <span />
            </div>

            <div className="t5-body">
              {list.map((o, i) => {
                const stMeta = STATUS[o.status];
                const stCls = STATUS_TONE[stMeta?.c] || "is-unv";
                const riskName = RISK[o.kind]?.[0] || "—";
                const rkCls = RISK_TONE[RISK[o.kind]?.[1]] || "";

                return (
                  <button
                    key={`${o.kind}-${o.id || o.iid || i}`}
                    type="button"
                    className="t5-row"
                    onClick={() => onOpenOption(o)}
                  >
                    <span className="t5-rank">{String(i + 1).padStart(2, "0")}</span>

                    <span className="t5-main">
                      <span className="t5-title">{o.title}</span>
                      <span className="t5-sub-line">
                        {o.sub && <span className="t5-sub">{o.sub}</span>}
                        {o.sub && o.detail && <span className="t5-sep" aria-hidden="true">·</span>}
                        <span className="t5-detail">{o.detail}</span>
                      </span>
                    </span>

                    <span className={`t5-status ${stCls}`}>
                      <i aria-hidden="true" />
                      <span>{stMeta?.plain || o.status}</span>
                    </span>

                    <span className={`t5-risk ${rkCls}`}>{riskName}</span>

                    <span className="t5-metric">
                      <b className="num">{pct(o.metric, 1)}</b>
                      <span className="t5-mlabel">{shortLabel(o.mlabel)}</span>
                      {infl != null && (
                        <span className="t5-real">
                          {o.metric - infl >= 0
                            ? `≈ ${pct(o.metric - infl, 1)} real`
                            : "Below inflation"}
                        </span>
                      )}
                    </span>

                    <span className="t5-arr" aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 12h14" />
                        <path d="M13 6l6 6-6 6" />
                      </svg>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <p className="t5-note">
          How we rank: options open to you come first, then the highest yearly figure. These figures
          are different kinds of return with different risks — not a recommendation.
          {blocked > 0
            ? ` ${blocked} option${blocked > 1 ? "s" : ""} hidden because the rules don't allow ${
                blocked > 1 ? "them" : "it"
              } for your profile.`
            : ""}
        </p>

        {(unconfirmed.length > 0 || noYieldAreas > 0) && (
          <p className="t5-note">
            Not ranked — yield not confirmed:{" "}
            {[
              unconfirmed.length ? unconfirmed.join(", ") : "",
              noYieldAreas
                ? `${noYieldAreas} property area${noYieldAreas > 1 ? "s" : ""} without a confirmed rent`
                : "",
            ]
              .filter(Boolean)
              .join("; ")}
            .
          </p>
        )}
      </div>
    </section>
  );
}
