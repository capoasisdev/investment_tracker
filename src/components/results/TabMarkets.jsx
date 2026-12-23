import React from "react";
import { useApp } from "../../context/AppContext";
import { pct } from "../../utils/formatters";
import { assessAll } from "../../utils/ruleEngine";
import { StatusBadge } from "../common/StatusBadge";
import { Tip } from "../common/Tip";

export function TabMarkets() {
  const { profile, docs, anyLoading, mktType, setMktType } = useApp();
  const c = docs[`countries/${profile.dest}`]?.data;

  if (!c) {
    return (
      <div className="card pending-box">
        {anyLoading ? <span className="spin big" /> : <span className="badge s-unv">Not yet researched</span>}
        <h2 style={{ marginTop: 12 }}>
          {anyLoading ? "Loading market data…" : "We don't have market data yet"}
        </h2>
      </div>
    );
  }

  const M = c.market;
  const AS = assessAll(profile, docs, anyLoading);
  const list = M.instruments.filter((x) => mktType === "all" || x.type === mktType);

  let gaps = false;
  const renderRow = (label, val, cls = "") => {
    if (!val) {
      gaps = true;
      return null;
    }
    return (
      <div className="out-row">
        <span>{label}</span>
        <b className={cls}>{val}</b>
      </div>
    );
  };

  const renderRateCard = (title, arr) => {
    const ok = arr.filter((x) => x.rate != null);
    if (ok.length < arr.length || !arr.length) gaps = true;
    if (!ok.length) return null;
    return (
      <div className="card">
        <h3>{title}</h3>
        <div className="tbl-wrap">
          <table>
            <tbody>
              {ok.map((x, i) => (
                <tr key={i}>
                  <td>{x.label}</td>
                  <td>{x.term}</td>
                  <td className="r num">
                    <b>{pct(x.rate, 2)}</b>
                  </td>
                  <td className="small muted">{x.asOf}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const hasDiv = M.instruments.some((x) => x.divYield != null);
  const hasBond = M.instruments.some((x) => x.bondYield != null);
  const hasTr = M.instruments.some((x) => x.tr5 != null);
  const ncol = 2 + (hasDiv ? 1 : 0) + (hasBond ? 1 : 0) + (hasTr ? 1 : 0);

  return (
    <>
      <div className="grid g2">
        <div className="card">
          <div className="card-h">
            <h2>Shares &amp; funds</h2>
            <StatusBadge status={AS.listed.overall} />
          </div>
          {renderRow("Stock exchange", M.exchange)}
          {renderRow("Regulator", M.regulator)}
          {M.foreignAccess ? (
            <p className="small" style={{ marginTop: 8 }}>
              <b>How foreigners invest:</b> {M.foreignAccess}
            </p>
          ) : (
            (gaps = true) && null
          )}
        </div>

        <div className="card">
          <div className="card-h">
            <h2>Banking</h2>
            <StatusBadge status={AS.deposits.overall} />
          </div>
          {renderRow("Currency", `${c.currency.code} · ${c.currency.name}`)}
          {renderRow("Central bank", c.centralBank)}
          {renderRow(
            <>
              {c.policyRate.name} <Tip term="policy rate" />
            </>,
            c.policyRate.rate != null ? pct(c.policyRate.rate, 2) : "",
            "num"
          )}
          {c.majorBanks.length > 0 ? (
            <div className="out-row">
              <span>Big banks</span>
              <span className="small" style={{ textAlign: "right" }}>
                {c.majorBanks.join(", ")}
              </span>
            </div>
          ) : (
            (gaps = true) && null
          )}
        </div>
      </div>

      {(c.depositRates.some((x) => x.rate != null) ||
        c.mortgageRates.some((x) => x.rate != null)) && (
        <div className="grid g2">
          {renderRateCard("Savings rates", c.depositRates)}
          {renderRateCard("Home loan rates", c.mortgageRates)}
        </div>
      )}

      {M.instruments.length > 0 && (
        <div className="card">
          <div className="card-h">
            <h2>Well-known investments</h2>
            <div className="row">
              {["all", "Stock", "ETF", "REIT", "Bond"].map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`btn sm${mktType === k ? " primary" : ""}`}
                  onClick={() => setMktType(k)}
                >
                  {k === "all" ? "All" : k === "Stock" ? "Shares" : `${k}s`}
                </button>
              ))}
            </div>
          </div>

          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  {hasDiv && (
                    <th scope="col" className="r">
                      Dividend yield <Tip term="dividend yield" />
                    </th>
                  )}
                  {hasBond && (
                    <th scope="col" className="r">
                      Bond yield <Tip term="bond yield" />
                    </th>
                  )}
                  {hasTr && (
                    <th scope="col" className="r">
                      5-yr return / yr
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {list.length > 0 ? (
                  list.map((x) => (
                    <tr key={x.id}>
                      <td>
                        {x.name} <span className="small muted mono">{x.ticker}</span>
                      </td>
                      <td>
                        <span className="tag">
                          {x.type === "ETF" ? "Index fund (ETF)" : x.type}
                        </span>{" "}
                        {x.type === "ETF" && <Tip term="ETF" />}
                        {x.type === "REIT" && <Tip term="REIT" />}
                      </td>
                      {hasDiv && (
                        <td className="r num">
                          {x.divYield != null ? pct(x.divYield, 2) : <span className="faint">—</span>}
                        </td>
                      )}
                      {hasBond && (
                        <td className="r num">
                          {x.bondYield != null ? pct(x.bondYield, 2) : <span className="faint">—</span>}
                        </td>
                      )}
                      {hasTr && (
                        <td className="r num">
                          {x.tr5 != null ? pct(x.tr5) : <span className="faint">—</span>}
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={ncol} className="muted small">
                      None of this type.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="small muted" style={{ marginTop: 8 }}>
            Approximate figures, not live prices. Past returns don't predict future returns. Not a
            recommendation to buy.
          </p>
        </div>
      )}

      {(c.tax.dividendWithholding ||
        c.tax.interestWithholding ||
        c.tax.rentalIncome ||
        c.tax.capitalGains) && (
        <div className="card">
          <h3>Tax for foreign investors</h3>
          {renderRow(
            <>
              On dividends <Tip term="withholding tax" />
            </>,
            c.tax.dividendWithholding
          )}
          {renderRow("On interest", c.tax.interestWithholding)}
          {renderRow("On rent", c.tax.rentalIncome)}
          {renderRow("On selling at a profit", c.tax.capitalGains)}
        </div>
      )}

      {gaps && <p className="partial">Some figures not yet confirmed from official sources.</p>}
    </>
  );
}
