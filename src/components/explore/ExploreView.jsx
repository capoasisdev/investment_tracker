import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { CMAP, COUNTRIES, POPULAR } from "../../data/countries";
import { cname, pct } from "../../utils/formatters";
import { FlagImg } from "../common/FlagImg";
import { NotifyCard } from "../profile/NotifyCard";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const SHORT_LABEL = {
  AE: "UAE",
  GB: "UK",
  US: "USA",
};

export function ExploreView() {
  const { profile, docs, loadDoc, openCountry, setView, setEditField } = useApp();
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("ALL");
  const pageRef = useRef(null);
  const inputId = useId();
  const requestedRef = useRef(false);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll("[data-exp-reveal]"));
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
  }, []);

  const recentSet = useMemo(() => new Set(profile.recent || []), [profile.recent]);

  // Balanced 8 quick destinations (recent first, then popular)
  const quick = useMemo(
    () =>
      [...(profile.recent || []), ...POPULAR]
        .filter((c, i, a) => CMAP[c] && a.indexOf(c) === i)
        .slice(0, 8),
    [profile.recent]
  );

  // Pre-load available dossiers once so quick cards show live central-bank policy rates
  useEffect(() => {
    if (requestedRef.current) return;
    requestedRef.current = true;
    quick.forEach((code) => {
      if (!docs?.[`countries/${code}`]) {
        loadDoc?.(`countries/${code}`);
      }
    });
  }, [docs, loadDoc, quick]);

  const q = query.trim().toLowerCase();

  const availableLetters = useMemo(() => {
    const s = new Set();
    COUNTRIES.forEach((c) => {
      const ch = c.name[0]?.toUpperCase();
      if (ch) s.add(ch);
    });
    return s;
  }, []);

  const filtered = useMemo(() => {
    return COUNTRIES.filter((c) => {
      if (q) {
        return c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q;
      }
      if (letter !== "ALL") {
        return c.name[0]?.toUpperCase() === letter;
      }
      return true;
    });
  }, [letter, q]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((c) => {
      const ch = c.name[0]?.toUpperCase() || "#";
      if (!map.has(ch)) map.set(ch, []);
      map.get(ch).push(c);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const showQuick = !q && letter === "ALL" && quick.length > 0;

  return (
    <div className="exp-page exp-anim" ref={pageRef}>
      <section className="exp-hero">
        <div className="exp-glass-sheen" aria-hidden="true" />
        <div className="exp-hero-in">
          <h1 className="exp-title">
            <span className="exp-title-in">Where would you like to invest?</span>
          </h1>
          <div className="exp-profile-bar" aria-label="Your profile summary">
            <span className="exp-pf-item">
              <span className="exp-pf-k">Citizenship</span>
              <span className="exp-pf-v">
                {cname(profile.citizenship)}
                <FlagImg code={profile.citizenship} />
                {profile.citizenship2 ? (
                  <>
                    {" + "}
                    {cname(profile.citizenship2)}
                    <FlagImg code={profile.citizenship2} />
                  </>
                ) : null}
              </span>
            </span>
            <span className="exp-pf-item">
              <span className="exp-pf-k">Living in</span>
              <span className="exp-pf-v">
                {cname(profile.origin)}
                <FlagImg code={profile.origin} />
                {profile.originStatus === "pr"
                  ? " (PR)"
                  : profile.originStatus === "visa"
                    ? " (visa)"
                    : ""}
              </span>
            </span>
            {profile.originRes && (
              <span className="exp-pf-item">
                <span className="exp-pf-k">Tax resident</span>
                <span className="exp-pf-v">
                  {profile.originRes === "resident" ? "Yes" : "No"}
                </span>
              </span>
            )}
            <button
              type="button"
              className="exp-profile-edit"
              onClick={() => {
                setView("profile");
                setEditField(null);
                window.scrollTo(0, 0);
              }}
            >
              Edit profile
            </button>
          </div>
        </div>
      </section>

      <div className="exp-body">
        <div className="exp-search-bar" role="search">
          <svg
            className="exp-search-ico"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <label htmlFor={inputId} className="visually-hidden">
            Search 195 countries
          </label>
          <input
            id={inputId}
            className="exp-search-input"
            type="search"
            placeholder="Search 195 countries by name or code…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          <span className="exp-search-count">
            {filtered.length} {filtered.length === 1 ? "country" : "countries"}
          </span>
          {query && (
            <button
              type="button"
              className="exp-search-clear"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>

        {showQuick && (
          <section className="exp-section" aria-label="Recent and popular countries">
            <div className="exp-sec-head">
              <h2>{recentSet.size > 0 ? "Recent & popular" : "Popular markets"}</h2>
              {profile.origin && (
                <button
                  type="button"
                  className="exp-home-tip"
                  onClick={() => openCountry(profile.origin)}
                >
                  <span>Or check options at home in</span>
                  <FlagImg code={profile.origin} />
                  <b>{cname(profile.origin)}</b>
                </button>
              )}
            </div>

            <div className="exp-quick-grid">
              {quick.map((code) => {
                const C = docs?.[`countries/${code}`]?.data;
                const rate = C?.policyRate?.rate;
                const isSelected = profile.dest === code;
                const isRecent = recentSet.has(code);
                const isHome = profile.origin === code;
                return (
                  <button
                    key={code}
                    type="button"
                    className={`exp-qcard${isSelected ? " is-selected" : ""}`}
                    onClick={() => openCountry(code)}
                  >
                    <div className="exp-qcard-top">
                      <img
                        src={`/flags/${code.toLowerCase()}.svg`}
                        alt=""
                        className="exp-qcard-flag"
                        loading="lazy"
                      />
                      {(isHome || isRecent) && (
                        <span className="exp-qcard-tag">
                          {isHome ? "Home" : "Recent"}
                        </span>
                      )}
                    </div>
                    <div className="exp-qcard-body">
                      <div>
                        <div className="exp-qcard-name">
                          {SHORT_LABEL[code] || cname(code)}
                        </div>
                        <div className="exp-qcard-sub num">
                          {rate != null
                            ? `Policy rate ${pct(rate, 2)}`
                            : C?.currency?.code || code}
                        </div>
                      </div>
                      <svg
                        className="exp-qcard-arr"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14" />
                        <path d="M13 6l6 6-6 6" />
                      </svg>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="exp-section exp-dir-sec" aria-label="All countries directory" data-exp-reveal="dir">
          <div className="exp-sec-head">
            <h2>All countries</h2>
          </div>

          {!q && (
            <nav className="exp-az" aria-label="Filter countries by starting letter">
              <button
                type="button"
                className={`exp-az-btn exp-az-all${letter === "ALL" ? " on" : ""}`}
                onClick={() => setLetter("ALL")}
              >
                All
              </button>
              {ALPHABET.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  disabled={!availableLetters.has(ch)}
                  className={`exp-az-btn${letter === ch ? " on" : ""}`}
                  onClick={() => setLetter(ch)}
                >
                  {ch}
                </button>
              ))}
            </nav>
          )}

          {grouped.length === 0 ? (
            <div className="exp-empty">
              No country matches &ldquo;{query}&rdquo;. Try a different name or 2-letter code.
            </div>
          ) : (
            <div className="exp-groups">
              {grouped.map(([ch, list]) => (
                <div key={ch}>
                  <h3 className="exp-group-h">{ch}</h3>
                  <div className="exp-dir-grid" role="list">
                    {list.map((c) => {
                      const isSel = profile.dest === c.code;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          role="listitem"
                          className={`exp-dir-item${isSel ? " is-selected" : ""}`}
                          onClick={() => openCountry(c.code)}
                        >
                          <FlagImg code={c.code} />
                          <span className="exp-dir-name">{c.name}</span>
                          {isSel && <span className="exp-dir-tick" aria-label="Selected">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="exp-notify" data-exp-reveal="notify">
          <NotifyCard />
        </div>
      </div>
    </div>
  );
}
