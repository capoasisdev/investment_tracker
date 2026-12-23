import React from "react";
import { useApp } from "../../context/AppContext";
import { STATUS } from "../../data/glossary";
import { cname, money, num } from "../../utils/formatters";
import { bizAssess, fxRate, getDestCurrency, getHomeCurrency } from "../../utils/ruleEngine";
import { FlagImg } from "../common/FlagImg";
import { Tip } from "../common/Tip";
import { NextCard } from "./NextCard";
import { ProvidersCard } from "./ProvidersCard";
import { AskInline, SideLine, StepsCard, VerifyCard } from "./TabSummary";

export function BusinessView() {
  const { profile, docs, anyLoading } = useApp();
  const B = docs[`business/${profile.dest}`]?.data;
  const BO = docs[`bizout/${profile.origin}`]?.data;

  if (!B) {
    return (
      <div className="card pending-box">
        {anyLoading ? <span className="spin big" /> : <span className="badge s-unv">Not yet researched</span>}
        <h2 style={{ marginTop: 12 }}>
          {anyLoading
            ? "Loading business setup rules…"
            : `We don't have business setup rules for ${cname(profile.dest)} yet`}
        </h2>
        <p className="muted small">
          Try United States (US), India (IN), or United Arab Emirates (AE) to explore full business
          formation guides.
        </p>
      </div>
    );
  }

  const AS = bizAssess(profile, docs, anyLoading);
  const st = STATUS[AS.overall];
  const dc = B.currency || getDestCurrency(profile, docs) || "USD";
  const hc = getHomeCurrency(profile, docs) || dc;
  const r = fxRate(hc, dc, profile, docs);
  const amt = num(profile.budget);
  const local = amt > 0 && r ? amt * r : null;

  const head =
    AS.overall === "Available"
      ? `Yes — you can start and own a business in ${cname(profile.dest)}`
      : AS.overall === "Conditional"
      ? `Yes, you can start a business in ${cname(profile.dest)} — with conditions`
      : AS.overall === "Approval required"
      ? `You'd need approval to start a business in ${cname(profile.dest)}`
      : AS.overall === "Restricted"
      ? `Owning a business in ${cname(profile.dest)} is generally not open to you`
      : "One more answer needed";

  const missing = [...new Set([...AS.origin.missing, ...AS.dest.missing])];

  const m2 = (v) => {
    if (v == null) return "—";
    if (v === 0) return "None required";
    return (
      <>
        {money(v, dc)}
        {hc !== dc && r ? <span className="conv">≈ {money(v / r, hc)}</span> : null}
      </>
    );
  };

  const openEntities = B.entities.filter(
    (e) =>
      /100|full|allowed|no restriction/i.test(e.foreignOwnership) &&
      !/not allowed|up to 49|sponsor/i.test(e.foreignOwnership)
  );
  const fit = (openEntities.length ? openEntities : B.entities)
    .filter((e) => local == null || e.minCapital == null || e.minCapital <= local)
    .sort((a, b) => (a.minCapital ?? 1e18) - (b.minCapital ?? 1e18))[0];

  const renderOrowCard = (title, rows) => {
    const have = rows.filter(([, v]) => v);
    if (!have.length) return null;
    return (
      <div className="card">
        <h2>{title}</h2>
        <div className="orow-list">
          {have.map(([k, v], i) => (
            <div key={i} className="out-row">
              <span className="orow-k">{k}</span>
              <span className="orow-v">{v}</span>
            </div>
          ))}
        </div>
        {have.length < rows.length && (
          <p className="partial">Some figures not yet confirmed from official sources.</p>
        )}
      </div>
    );
  };

  const web = [`business/${profile.dest}`, `bizout/${profile.origin}`]
    .map((k) => docs[k]?.meta)
    .filter(Boolean)
    .every((m) => m.method === "web-researched");

  return (
    <>
      <div className={`answer ${st.c}`}>
        <div className="ans-icon">{st.icon}</div>
        <div className="ans-body">
          <div className="ans-k">Start a business</div>
          <h1>{head}</h1>
          <p>{B.summary}</p>
          {missing.length > 0 && <AskInline fields={missing} />}
        </div>
      </div>

      {AS.overall !== "Unverified" && (
        <div className="card concl">
          <div className="card-h">
            <h2>Your bottom line</h2>
            <span className="tag offer">Ideas only — not advice</span>
          </div>
          <ol className="bl">
            <li>
              <b>Can you?</b>
              <span>
                {
                  {
                    Available: "Yes — you can own a company here.",
                    Conditional: "Yes, if you meet the conditions below.",
                    "Approval required": "Only after an approval or registration.",
                    Restricted: "Not with your current profile.",
                  }[AS.overall]
                }{" "}
                {AS.dest.text}
              </span>
            </li>
            {fit && (
              <li>
                <b>Simplest structure for you</b>
                <span>
                  <b>{fit.name}</b>
                  {fit.localName ? ` (${fit.localName})` : ""} — {fit.foreignOwnership || ""}.
                  Minimum capital:{" "}
                  {fit.minCapital === 0
                    ? "none"
                    : fit.minCapital != null
                    ? money(fit.minCapital, dc)
                    : "varies"}
                  ; setup {fit.setupTime || "time varies"}
                  {fit.setupCost ? `, about ${money(fit.setupCost, dc)} in fees` : ""}.
                </span>
              </li>
            )}
            {local != null && fit && fit.minCapital > 0 && (
              <li>
                <b>Your amount</b>
                <span>
                  {money(amt, hc)} (≈ {money(local, dc)}){" "}
                  {local >= fit.minCapital ? "covers" : "does not cover"} the minimum capital
                  {local >= fit.minCapital
                    ? `, leaving about ${money(
                        local - fit.minCapital - (fit.setupCost ?? 0),
                        dc
                      )} for running costs${
                        fit.setupCost != null ? "" : " before setup fees (not confirmed)"
                      }.`
                    : "."}
                </span>
              </li>
            )}
            {B.founderVisas.length > 0 && (
              <li>
                <b>To live there and run it</b>
                <span>
                  {B.founderVisas[0].name}
                  {B.founderVisas[0].minInvestment
                    ? ` — usually needs about ${money(B.founderVisas[0].minInvestment, dc)} invested`
                    : ""}
                  . {B.founderVisas[0].note}
                </span>
              </li>
            )}
            {(BO?.limits || BO?.approvals) && (
              <li>
                <b>Rules in {cname(profile.origin)}</b>
                <span>{[BO.limits, BO.approvals].filter(Boolean).join(" ")}</span>
              </li>
            )}
            {B.taxes.corporateTax && (
              <li>
                <b>Company tax</b>
                <span>{B.taxes.corporateTax}</span>
              </li>
            )}
          </ol>
        </div>
      )}

      <div className="card">
        <h3>Why — both countries' rules</h3>
        <SideLine
          label={`Investing in a business from ${cname(profile.origin)}`}
          res={AS.origin}
        />
        <SideLine
          label={`Owning a business in ${cname(profile.dest)}`}
          res={AS.dest}
        />
      </div>

      <div className="card">
        <div className="card-h">
          <h2>Types of company you can set up</h2>
          <span className="small muted">
            Capital in {dc}
            {hc !== dc ? ` (≈ ${hc})` : ""}
          </span>
        </div>
        <div className="ents">
          {B.entities.map((e) => {
            const isFit = fit && e.id === fit.id;
            return (
              <div key={e.id} className={`ent${isFit ? " fit" : ""}`}>
                <div className="ent-head">
                  <h3>
                    {e.name}
                    {e.localName && <span className="ent-abbr"> · {e.localName}</span>}
                  </h3>
                  {isFit && <span className="fitbadge">Simplest for you</span>}
                </div>
                <div className="orow-list">
                  {e.foreignOwnership && (
                    <div className="out-row">
                      <span className="orow-k">Foreign ownership</span>
                      <b className="orow-v">{e.foreignOwnership}</b>
                    </div>
                  )}
                  {e.minCapital != null && (
                    <div className="out-row">
                      <span className="orow-k">Minimum capital</span>
                      <span className="orow-v num">
                        {m2(e.minCapital)}
                        {e.minCapitalNote && (
                          <span className="ent-cap-note">{e.minCapitalNote}</span>
                        )}
                      </span>
                    </div>
                  )}
                  {e.minCapital == null && e.minCapitalNote && (
                    <div className="out-row">
                      <span className="orow-k">Capital note</span>
                      <span className="orow-v">{e.minCapitalNote}</span>
                    </div>
                  )}
                  {e.liability && (
                    <div className="out-row">
                      <span className="orow-k">Liability</span>
                      <span className="orow-v">{e.liability}</span>
                    </div>
                  )}
                  {e.localDirector && (
                    <div className="out-row">
                      <span className="orow-k">Local director / partner</span>
                      <span className="orow-v">{e.localDirector}</span>
                    </div>
                  )}
                  {e.setupTime && (
                    <div className="out-row">
                      <span className="orow-k">Setup time</span>
                      <span className="orow-v">{e.setupTime}</span>
                    </div>
                  )}
                  {e.setupCost != null && e.setupCost > 0 && (
                    <div className="out-row">
                      <span className="orow-k">Approx. setup cost</span>
                      <span className="orow-v num">{m2(e.setupCost)}</span>
                    </div>
                  )}
                </div>
                {e.bestFor && (
                  <p className="ent-best">
                    <span>Good for:</span> {e.bestFor}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {B.zones.length > 0 && (
        <div className="card">
          <h2>Free zones &amp; special economic zones</h2>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Zone</th>
                  <th scope="col">Why founders choose it</th>
                  <th scope="col" className="r">Min. capital</th>
                </tr>
              </thead>
              <tbody>
                {B.zones.map((z, i) => (
                  <tr key={i}>
                    <td>
                      <b>{z.name}</b>
                      {z.note && <div className="small muted">{z.note}</div>}
                    </td>
                    <td className="small">{z.benefits}</td>
                    <td className="r num small">{m2(z.minCapital)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid g2">
        {renderOrowCard("Taxes for your company", [
          ["Corporate tax", B.taxes.corporateTax],
          ["VAT / GST / sales tax", B.taxes.vat],
          [
            <>
              Tax on dividends paid abroad <Tip term="withholding tax" />
            </>,
            B.taxes.dividendWithholding,
          ],
          ["Payroll / social security", B.taxes.payroll],
        ])}
        {renderOrowCard("What every company needs", [
          ["Registered address", B.requirements.registeredAddress],
          ["Bank account", B.requirements.bankAccount],
          ["Licences", B.requirements.licences],
          ["Accounts & filings", B.requirements.accounting],
        ])}
      </div>

      {B.founderVisas.length > 0 && (
        <div className="card">
          <h2>Visas for founders &amp; investors</h2>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Visa</th>
                  <th scope="col" className="r">Typical investment</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                {B.founderVisas.map((v, i) => (
                  <tr key={i}>
                    <td>
                      <b>{v.name}</b>
                    </td>
                    <td className="r num small">{m2(v.minInvestment)}</td>
                    <td className="small">{v.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {B.restrictedSectors.length > 0 && (
        <div className="card">
          <h2>Sectors closed or limited for foreigners</h2>
          <div className="quick">
            {B.restrictedSectors.map((x, i) => (
              <span key={i} className="chip">
                {x}
              </span>
            ))}
          </div>
        </div>
      )}

      {BO && (
        <div className="card">
          <h2>
            <FlagImg code={profile.origin} /> Rules in {cname(profile.origin)} for owning a
            business abroad
          </h2>
          <p className="small muted">{BO.summary}</p>
          <div className="orow-list">
            {[
              ["Limits", BO.limits],
              ["Approvals", BO.approvals],
              ["Reporting", BO.reporting],
              ["Tax on profits & dividends", BO.taxes],
              ["Bringing profits home", BO.repatriation],
            ]
              .filter((x) => x[1])
              .map(([k, v]) => (
                <div key={k} className="out-row">
                  <span className="orow-k">{k}</span>
                  <span className="orow-v">{v}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      <StepsCard steps={B.steps} title="Steps to set up your business" />
      <VerifyCard items={B.verify} />
      <ProvidersCard topic="business" />
      <NextCard />

      <div className="disclaimer">
        We are not a registered company-formation agent, lawyer or tax adviser. Figures (capital,
        fees, timelines, tax rates) are approximate and researched automatically — confirm with the
        official company registry and a licensed local adviser before you act.
      </div>

      <p className="small muted prov">
        {web ? "✓ Researched from official sources" : "⚠ Reference summary — confirm locally"}
        {B.sources.length > 0 && (
          <>
            {" "}
            · Sources:{" "}
            {B.sources.slice(0, 4).map((s, i) => (
              <React.Fragment key={i}>
                {i > 0 ? ", " : ""}
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.publisher}
                  </a>
                ) : (
                  s.publisher
                )}
              </React.Fragment>
            ))}
          </>
        )}
      </p>
    </>
  );
}
