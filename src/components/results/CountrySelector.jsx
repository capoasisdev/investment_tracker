import React, { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { COUNTRIES, POPULAR } from "../../data/countries";
import { SEED_DOCS } from "../../data/seedCountries";
import { cname } from "../../utils/formatters";
import { FlagImg } from "../common/FlagImg";

export function CountrySelector({ compact = false }) {
  const { profile, docs, switchOpen, setSwitchOpen, openCountry } = useApp();
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!switchOpen) {
      setQuery("");
      return;
    }
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));

    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setSwitchOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setSwitchOpen(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [switchOpen, setSwitchOpen]);

  const hasStored = (c) =>
    Boolean(
      (docs[`countries/${c}`] && docs[`dest/${c}`]) ||
        (SEED_DOCS[`countries/${c}`] && SEED_DOCS[`dest/${c}`])
    );

  const q = query.toLowerCase().trim();
  const matches = q
    ? COUNTRIES.filter(
        (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q
      )
    : [];

  const recent = profile.recent.filter((c) => c !== profile.dest).slice(0, 5);
  const popular = POPULAR.filter((c) => c !== profile.dest && !recent.includes(c));

  const renderItem = (c) => (
    <button
      key={c}
      type="button"
      role="option"
      aria-selected={c === profile.dest}
      className={`citem${c === profile.dest ? " on" : ""}`}
      onClick={() => openCountry(c)}
    >
      <span className="fl">
        <FlagImg code={c} />
      </span>
      {cname(c)}
      {c === profile.dest ? (
        <span className="tick">✓</span>
      ) : hasStored(c) ? (
        <span className="tick fast" title="Already researched — loads instantly">
          ⚡
        </span>
      ) : null}
    </button>
  );

  return (
    <div className="switch" ref={wrapRef}>
      <button
        type="button"
        className="country-btn"
        aria-haspopup="listbox"
        aria-expanded={switchOpen}
        onClick={() => setSwitchOpen((v) => !v)}
      >
        <FlagImg code={profile.dest} />
        <span className="cname">{cname(profile.dest)}</span>
        <svg
          className={`chev-ico${switchOpen ? " is-open" : ""}`}
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {!compact && (
        <button
          type="button"
          className="btn sm ghost"
          onClick={() => setSwitchOpen((v) => !v)}
        >
          Change country
        </button>
      )}

      {switchOpen && (
        <div className="dd" role="dialog" aria-label="Choose a country">
          <input
            ref={inputRef}
            id="country-switch-search"
            name="countrySwitchSearch"
            className="search small"
            type="search"
            placeholder={`Type to search all ${COUNTRIES.length} countries…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && q && matches.length > 0) {
                openCountry(matches[0].code);
              }
            }}
            autoComplete="off"
            aria-label="Search countries"
          />
          <div className="ddlist" role="listbox">
            {q ? (
              matches.length > 0 ? (
                matches.map((c) => renderItem(c.code))
              ) : (
                <p className="small muted" style={{ padding: 10 }}>
                  No country matches that.
                </p>
              )
            ) : (
              <>
                {recent.length > 0 && (
                  <>
                    <div className="ddsec">Recently viewed</div>
                    <div className="quick dd-chips">
                      {recent.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className="chip big"
                          onClick={() => openCountry(c)}
                        >
                          <FlagImg code={c} /> {cname(c)}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {popular.length > 0 && (
                  <>
                    <div className="ddsec">Popular</div>
                    <div className="quick dd-chips">
                      {popular.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className="chip big"
                          onClick={() => openCountry(c)}
                        >
                          <FlagImg code={c} /> {cname(c)}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="ddsec">All countries (A–Z)</div>
                {COUNTRIES.map((c) => renderItem(c.code))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
