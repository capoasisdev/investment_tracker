import React, { useId, useState } from "react";
import { CMAP, COUNTRIES } from "../../data/countries";
import { cname } from "../../utils/formatters";
import { FlagImg } from "../common/FlagImg";

export function CountryPicker({
  value,
  onPick,
  title,
  hint,
  quick = [],
  quickLabel = "Popular",
  headingTag = "h2",
}) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const q = query.toLowerCase().trim();

  const filtered = q
    ? COUNTRIES.filter(
        (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q
      ).slice(0, 12)
    : [];
  const quickList = quick.filter((c) => CMAP[c]).slice(0, 8);

  const Heading = headingTag;

  return (
    <div>
      <Heading className="prof-q">{title}</Heading>
      {hint && <p className="prof-qh">{hint}</p>}
      <label htmlFor={inputId} className="visually-hidden">
        Search countries
      </label>
      <div className="prof-search-wrap">
        <svg
          className="prof-search-ico"
          width="17"
          height="17"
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
          id={inputId}
          className="prof-search-input"
          type="search"
          placeholder="Type a country name…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            className="prof-search-clear"
            aria-label="Clear search"
            onClick={() => setQuery("")}
          >
            ×
          </button>
        )}
      </div>

      {q ? (
        <div className="prof-clist" role="listbox" aria-label={title}>
          {filtered.length === 0 ? (
            <p className="prof-cempty">No country matches "{query}".</p>
          ) : (
            filtered.map((c) => (
              <button
                key={c.code}
                type="button"
                role="option"
                aria-selected={value === c.code}
                className={`prof-citem${value === c.code ? " is-on" : ""}`}
                onClick={() => {
                  setQuery("");
                  onPick(c.code);
                }}
              >
                <FlagImg code={c.code} />
                <span>{c.name}</span>
                {value === c.code && <span className="prof-ctick">✓</span>}
              </button>
            ))
          )}
        </div>
      ) : (
        quickList.length > 0 && (
          <>
            {quickLabel && <div className="prof-quick-lbl">{quickLabel}</div>}
            <div className="prof-quick">
              {quickList.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`prof-qchip${value === c ? " is-on" : ""}`}
                  onClick={() => {
                    setQuery("");
                    onPick(c);
                  }}
                >
                  <FlagImg code={c} />
                  <span>{c === "AE" ? "UAE" : cname(c)}</span>
                </button>
              ))}
            </div>
          </>
        )
      )}

      {!q && value && !quickList.includes(value) && CMAP[value] && (
        <p className="prof-selected-note">
          Selected: <FlagImg code={value} /> <b>{cname(value)}</b>
        </p>
      )}
    </div>
  );
}

export function MultiCountryPicker({
  selected,
  onToggle,
  onClear,
  title,
  hint,
  extraTitleContent = null,
  alwaysOpen = false,
}) {
  const [wantAny, setWantAny] = useState(alwaysOpen || selected.length > 0);
  const [query, setQuery] = useState("");
  const inputId = useId();
  const isYes = alwaysOpen || wantAny || selected.length > 0;
  const q = query.toLowerCase().trim();
  const matches = q
    ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 8)
    : [];

  return (
    <div>
      {title && (
        <h3 className="prof-sq">
          <span>{title}</span> {extraTitleContent}
        </h3>
      )}
      {hint && <p className="prof-sq-hint">{hint}</p>}

      <div className="prof-inline-row">
        {!alwaysOpen && (
          <div className="prof-seg" role="radiogroup" aria-label={title || "Select option"}>
            <button
              type="button"
              role="radio"
              aria-checked={!isYes}
              className={!isYes ? "is-on" : ""}
              onClick={() => {
                setWantAny(false);
                setQuery("");
                if (onClear) onClear();
                else selected.forEach((c) => onToggle(c));
              }}
            >
              No
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={isYes}
              className={isYes ? "is-on" : ""}
              onClick={() => setWantAny(true)}
            >
              Yes
            </button>
          </div>
        )}

        {isYes && (
          <div className="prof-inline-search">
            <label htmlFor={inputId} className="visually-hidden">
              Add a country
            </label>
            <div className="prof-search-wrap is-sm" style={{ marginTop: 0 }}>
              <input
                id={inputId}
                className="prof-search-input"
                type="search"
                placeholder="+ Add a country…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  className="prof-search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  ×
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {isYes && selected.length > 0 && (
        <div className="prof-multi-selected" style={{ marginTop: 10 }}>
          {selected.map((c) => (
            <button
              key={c}
              type="button"
              className="prof-qchip is-on"
              onClick={() => onToggle(c)}
              title="Remove"
            >
              <FlagImg code={c} />
              <span>{cname(c)}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}

      {isYes && q && (
        <div className="prof-addlist" style={{ maxWidth: 460 }}>
          {matches.length > 0 ? (
            matches.map((c) => (
              <button
                key={c.code}
                type="button"
                className="prof-citem"
                onClick={() => {
                  onToggle(c.code);
                  setQuery("");
                }}
              >
                <FlagImg code={c.code} />
                <span>{c.name}</span>
                <span className="prof-ctick">{selected.includes(c.code) ? "✓" : "+"}</span>
              </button>
            ))
          ) : (
            <p className="small muted" style={{ padding: "6px 8px", margin: 0 }}>
              No match
            </p>
          )}
        </div>
      )}
    </div>
  );
}
