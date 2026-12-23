import React, { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { CMAP, CUR } from "../../data/countries";
import { cname, pct } from "../../utils/formatters";
import { fxRate, getHomeCurrency } from "../../utils/ruleEngine";
import { CountrySelector } from "../results/CountrySelector";
import { FlagImg } from "./FlagImg";
import { WorldMap } from "./WorldMap";

function FlagBackdrop({ code, showCard = false }) {
  if (!code || !CMAP[code]) return null;
  const src = `/flags/${code.toLowerCase()}.svg`;
  return (
    <>
      <svg className="hero-flag-bg" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
        <image href={src} width="400" height="300" preserveAspectRatio="none" />
      </svg>
      {showCard && (
        <figure className="hero-flag-card">
          <img src={src} alt={`Flag of ${cname(code)}`} />
          <span className="hero-folds" aria-hidden="true" />
        </figure>
      )}
    </>
  );
}

export function WelcomeBanner() {
  return (
    <section className="welcome">
      <div className="welcome-txt">
        <h1 id="main-content" tabIndex={-1}>
          Global Investment Explorer
        </h1>
        <p>
          Rules, rates, property prices and taxes for investing in any of 195 countries —
          worked out for where you live and the passport you hold.
        </p>
      </div>
      <div className="welcome-map">
        <WorldMap mode="welcome" />
      </div>
    </section>
  );
}

export function ExploreBanner() {
  const { profile } = useApp();
  if (!profile.origin) return null;
  return (
    <section className="hero hero-slim">
      <div className="hero-art">
        <FlagBackdrop code={profile.origin} showCard />
      </div>
      <div className="hero-in">
        <div className="hero-txt">
          <div className="hero-route">
            You live in <FlagImg code={profile.origin} /> {cname(profile.origin)}
          </div>
          <h1 id="main-content" tabIndex={-1} className="hero-name">
            Where would you like to invest?
          </h1>
        </div>
      </div>
    </section>
  );
}

export function CountryToolbar() {
  const { profile, setView } = useApp();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={`res-util${stuck ? " is-stuck" : ""}`} role="region" aria-label="Country toolbar">
      <div className="res-util-in">
        <div className="res-crumb">
          <button
            type="button"
            className="res-back"
            onClick={() => {
              setView("explore");
              window.scrollTo(0, 0);
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
            <span>All countries</span>
          </button>
          <span className="res-crumb-sep" aria-hidden="true" />
          <div className="res-switch">
            <CountrySelector compact />
          </div>
        </div>

        <div className="res-profile" aria-label="Your profile summary">
          <span className="res-pf-item">
            <span className="res-pf-k">Citizenship</span>
            <span className="res-pf-v">{cname(profile.citizenship)}</span>
          </span>
          <span className="res-pf-item">
            <span className="res-pf-k">Living in</span>
            <span className="res-pf-v">{cname(profile.origin)}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function CountryHero() {
  const { profile, docs } = useApp();
  const C = docs[`countries/${profile.dest}`]?.data;
  const dc = C?.currency?.code || CUR[profile.dest] || "";
  const h = getHomeCurrency(profile, docs);
  const r = h && dc && h !== dc ? fxRate(h, dc, profile, docs) : null;
  const fx = docs["fx/latest"]?.data;
  const isDomestic = profile.origin === profile.dest;

  return (
    <section className="res-hero">
      <div className="res-hero-in">
        {/* Main 2-column country hero */}
        <div className="res-hero-grid">
          <div className="res-hero-left">
            {!isDomestic && (
              <div className="res-route">
                <span className="res-route-k">Investing from</span>
                <span className="res-route-v">
                  <FlagImg code={profile.origin} />
                  <span>{cname(profile.origin)}</span>
                </span>
              </div>
            )}

            <h1 className="res-title">
              <img
                src={`/flags/${profile.dest.toLowerCase()}.svg`}
                alt={`${cname(profile.dest)} flag`}
                className="res-flag"
              />
              <span>{cname(profile.dest)}</span>
            </h1>

            <div className={`res-facts${r ? " has-fx" : ""}`}>
              {dc && (
                <div className="res-fact">
                  <span className="res-fact-k">Currency</span>
                  <span className="res-fact-v">{dc}</span>
                  {C?.currency?.name && (
                    <span className="res-fact-s">{C.currency.name}</span>
                  )}
                </div>
              )}
              {C && C.policyRate?.rate != null && (
                <div className="res-fact">
                  <span className="res-fact-k">Central bank rate</span>
                  <span className="res-fact-v num">{pct(C.policyRate.rate, 2)}</span>
                  {C.policyRate.asOf && (
                    <span className="res-fact-s">as of {C.policyRate.asOf}</span>
                  )}
                </div>
              )}
              {r && (
                <div className="res-fact res-fact-wide">
                  <span className="res-fact-k">Exchange rate</span>
                  <span className="res-fact-v num">
                    1 {h} = {(+r).toPrecision(4)} {dc}
                  </span>
                  {fx?.date && <span className="res-fact-s">as of {fx.date}</span>}
                </div>
              )}
            </div>
          </div>

          <div className="res-map-wrap">
            <WorldMap from={profile.origin} to={profile.dest} />
            {!isDomestic && (
              <div className="res-map-key">
                <span>
                  <i className="k-from-dot" />
                  {cname(profile.origin)}
                </span>
                <span>
                  <i className="k-to-dot" />
                  {cname(profile.dest)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
