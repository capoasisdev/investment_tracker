import React, { useId, useState } from "react";
import { useApp } from "../../context/AppContext";
import { COUNTRIES, CURRENCY_CHOICES, EXAMPLES } from "../../data/countries";
import { PROFILE_DEFAULTS, RISK_MIX } from "../../data/glossary";
import { clone, cname } from "../../utils/formatters";
import { FlagImg } from "../common/FlagImg";
import { Tip } from "../common/Tip";
import { CountryPicker, MultiCountryPicker } from "./CountryPicker";

function SecondPassportField({ primary, value, onChange }) {
  const [wantSecond, setWantSecond] = useState(Boolean(value));
  const [query, setQuery] = useState("");
  const inputId = useId();
  const isYes = wantSecond || Boolean(value);
  const q = query.toLowerCase().trim();
  const matches = q
    ? COUNTRIES.filter(
        (c) =>
          c.code !== primary &&
          (c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q)
      ).slice(0, 8)
    : [];

  return (
    <div>
      <div className="prof-inline-row">
        <div className="prof-seg" role="radiogroup" aria-label="Do you hold a second passport?">
          <button
            type="button"
            role="radio"
            aria-checked={!isYes}
            className={!isYes ? "is-on" : ""}
            onClick={() => {
              setWantSecond(false);
              setQuery("");
              onChange("");
            }}
          >
            No
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isYes}
            className={isYes ? "is-on" : ""}
            onClick={() => setWantSecond(true)}
          >
            Yes
          </button>
        </div>

        {isYes && value && (
          <button
            type="button"
            className="prof-qchip is-on"
            onClick={() => onChange("")}
            title="Remove second passport"
          >
            <FlagImg code={value} />
            <span>{cname(value)}</span>
            <span aria-hidden="true">×</span>
          </button>
        )}

        {isYes && !value && (
          <div className="prof-inline-search">
            <label htmlFor={inputId} className="visually-hidden">
              Search for second passport country
            </label>
            <div className="prof-search-wrap is-sm" style={{ marginTop: 0 }}>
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
          </div>
        )}
      </div>

      {isYes && !value && q && (
        <div className="prof-addlist" style={{ maxWidth: 460 }}>
          {matches.length > 0 ? (
            matches.map((c) => (
              <button
                key={c.code}
                type="button"
                className="prof-citem"
                onClick={() => {
                  onChange(c.code);
                  setQuery("");
                }}
              >
                <FlagImg code={c.code} />
                <span>{c.name}</span>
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

const STEP_LABELS = {
  live: "Residence",
  status: "Status & tax",
  passport: "Passport",
  extras: "Optional",
};

export function ProfileWizard() {
  const {
    profile,
    updateProfile,
    profileDone,
    profileComplete,
    setProfileDone,
    setWizardMode,
    pstep,
    setPstep,
    visibleSteps,
    setView,
    setEditField,
    resetProp,
    loadRoute,
    showToast,
  } = useApp();

  const steps = visibleSteps();
  const safeStep = Math.min(pstep, steps.length - 1);
  const key = steps[safeStep];
  const originName = cname(profile.origin);

  const pickCountry = (field, code) => {
    updateProfile((prev) => {
      const next = { ...prev, [field]: code };
      if (field === "origin" && prev.originStatus === "citizen") {
        next.citizenship = code;
      }
      return next;
    });
    if (field === "origin") resetProp();
    setPstep(Math.min(safeStep + 1, steps.length - 1));
    window.scrollTo(0, 0);
  };

  const toggleMulti = (field, code) => {
    updateProfile((prev) => {
      const arr = prev[field] || [];
      return {
        ...prev,
        [field]: arr.includes(code) ? arr.filter((x) => x !== code) : [...arr, code],
      };
    });
  };

  const chooseStatus = (val) => {
    updateProfile((prev) => ({
      ...prev,
      originStatus: val,
      citizenship:
        val === "citizen"
          ? prev.origin
          : prev.citizenship === prev.origin
          ? ""
          : prev.citizenship,
    }));
  };

  const canNext =
    key === "live"
      ? Boolean(profile.origin)
      : key === "status"
      ? Boolean(profile.originStatus)
      : key === "passport"
      ? Boolean(profile.citizenship)
      : true;

  const saveAndExplore = () => {
    setProfileDone(true);
    setWizardMode(false);
    setEditField(null);
    updateProfile((p) => p, true);
    showToast("Profile saved");
    if (profile.dest) {
      resetProp();
      setView("results");
      loadRoute(profile, { biz: false, providers: false });
    } else {
      setView("explore");
    }
    window.scrollTo(0, 0);
  };

  const applyExample = (ex) => {
    const next = { ...clone(PROFILE_DEFAULTS), ...clone(ex.p) };
    updateProfile(next, true);
    setProfileDone(true);
    setWizardMode(false);
    setView("explore");
    window.scrollTo(0, 0);
  };

  return (
    <div className="prof-page">
      <section className="prof-hero">
        <div className="prof-hero-in">
          {!profileComplete && (
            <div className="prof-req">
              <span className="prof-req-dot" aria-hidden="true" />
              <span>
                Required before exploring countries
                {profile.dest ? ` — straight to ${cname(profile.dest)} after setup` : ""}
              </span>
            </div>
          )}
          <h1 id="main-content" tabIndex={-1}>
            Set up your profile
          </h1>
          <p className="prof-hero-sub">
            Answer 3 quick questions so every country rule, rate, and tax check fits your profile.
            Extras on the last step are optional.
          </p>

          <div className="prof-stepper" aria-label={`Step ${safeStep + 1} of ${steps.length}`}>
            {steps.map((sKey, i) => {
              const cls = i < safeStep ? "is-done" : i === safeStep ? "is-on" : "";
              return (
                <div key={sKey} className={`prof-step ${cls}`}>
                  <div className="prof-step-bar" />
                  <span className="prof-step-lbl">
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <span>{STEP_LABELS[sKey] || sKey}</span>
                  </span>
                </div>
              );
            })}
          </div>

          {safeStep > 0 && profile.origin && (
            <div className="prof-crumbs">
              <span>
                Lives in <FlagImg code={profile.origin} /> <b>{originName}</b>
              </span>
              {profile.citizenship ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Citizen of <FlagImg code={profile.citizenship} />{" "}
                    <b>{cname(profile.citizenship)}</b>
                  </span>
                </>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <section className="prof-body">
        <div className="prof-wrap">
          <div className="prof-card">
            {key === "live" && (
              <CountryPicker
                value={profile.origin}
                onPick={(c) => pickCountry("origin", c)}
                title="Which country do you live in?"
                hint="Start with your home country. You can explore investing anywhere after."
                quick={["IN", "US", "GB", "AE", "SG", "AU", "CA", "DE"]}
                headingTag="h2"
              />
            )}

            {key === "status" && (
              <div>
                <h2 className="prof-q">
                  What's your status in <FlagImg code={profile.origin} /> {originName}?
                </h2>
                <p className="prof-qh">This decides the rules for moving your money abroad.</p>
                <div className="prof-choices">
                  {[
                    ["citizen", "I'm a citizen", `I hold a passport from ${originName}`],
                    ["pr", "Permanent resident", "PR, green card or settled status"],
                    ["visa", "On a visa", "Work, study or family visa"],
                  ].map(([val, label, sub]) => (
                    <button
                      key={val}
                      type="button"
                      className={`prof-choice${profile.originStatus === val ? " is-on" : ""}`}
                      onClick={() => chooseStatus(val)}
                    >
                      <b>{label}</b>
                      <span>{sub}</span>
                    </button>
                  ))}
                </div>

                <h3 className="prof-sq">
                  <span>Do you pay tax in {originName}?</span>
                  <Tip term="tax resident" />
                </h3>
                <div className="prof-choices">
                  {[
                    ["resident", "Yes", "I'm a tax resident"],
                    ["nonresident", "No", "Not a tax resident"],
                    ["unsure", "Not sure", "Skip for now"],
                  ].map(([val, label, sub]) => (
                    <button
                      key={val}
                      type="button"
                      className={`prof-choice${profile.originRes === val ? " is-on" : ""}`}
                      onClick={() => updateProfile({ originRes: val })}
                    >
                      <b>{label}</b>
                      <span>{sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {key === "passport" && (
              <CountryPicker
                value={profile.citizenship}
                onPick={(c) => pickCountry("citizenship", c)}
                title="Which passport do you hold?"
                hint="Your citizenship decides how other countries treat you as an investor."
                quick={["IN", "US", "GB", "CN", "PK", "BD", "PH", "NG", "DE", "NO"]}
                headingTag="h2"
              />
            )}

            {key === "extras" && (
              <div>
                <h2 className="prof-q">Anything else?</h2>
                <p className="prof-qh">
                  Optional — adding these can unlock additional eligibility rules and estimates.
                </p>

                <h3 className="prof-sq">A second passport?</h3>
                <SecondPassportField
                  primary={profile.citizenship}
                  value={profile.citizenship2}
                  onChange={(code) => updateProfile({ citizenship2: code })}
                />

                <MultiCountryPicker
                  selected={profile.prCountries}
                  onToggle={(c) => toggleMulti("prCountries", c)}
                  onClear={() => updateProfile({ prCountries: [] })}
                  title="Permanent residence or long-term visa elsewhere?"
                  hint="For example a US green card, a UAE residence visa or Canadian PR."
                />

                <MultiCountryPicker
                  selected={profile.diasporaCountries}
                  onToggle={(c) => toggleMulti("diasporaCountries", c)}
                  onClear={() => updateProfile({ diasporaCountries: [] })}
                  title="An overseas-citizen card for any country?"
                  extraTitleContent={<Tip term="diaspora status" />}
                  hint="For example India's OCI card."
                />

                <h3 className="prof-sq">
                  <span>Roughly how much would you like to invest?</span>
                  <span className="small muted">(optional)</span>
                </h3>
                <input
                  className="prof-input"
                  type="number"
                  min="0"
                  aria-label="Investment budget"
                  value={profile.budget}
                  onChange={(e) => updateProfile({ budget: e.target.value })}
                  placeholder="Amount"
                />

                <h3 className="prof-sq">How comfortable are you with risk?</h3>
                <div className="prof-choices">
                  {Object.entries(RISK_MIX).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      className={`prof-choice${(profile.risk || "balanced") === k ? " is-on" : ""}`}
                      onClick={() => updateProfile({ risk: k })}
                    >
                      <b>{v.label}</b>
                      <span>{v.desc}</span>
                    </button>
                  ))}
                </div>

                <h3 className="prof-sq">Show prices in</h3>
                <select
                  className="prof-select"
                  aria-label="Display currency"
                  value={profile.homeCur}
                  onChange={(e) => updateProfile({ homeCur: e.target.value })}
                >
                  <option value="AUTO">My home currency ({originName})</option>
                  {CURRENCY_CHOICES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="prof-nav">
            {safeStep > 0 ? (
              <button
                type="button"
                className="prof-btn-back"
                onClick={() => setPstep(Math.max(safeStep - 1, 0))}
              >
                ← Back
              </button>
            ) : (
              <span />
            )}
            {key === "extras" ? (
              <button
                type="button"
                className="prof-btn-next"
                onClick={saveAndExplore}
              >
                Save and start exploring →
              </button>
            ) : (
              <button
                type="button"
                className="prof-btn-next"
                disabled={!canNext}
                onClick={() => {
                  setPstep(Math.min(safeStep + 1, steps.length - 1));
                  window.scrollTo(0, 0);
                }}
              >
                Next →
              </button>
            )}
          </div>

          {safeStep === 0 && !profileDone && (
            <div className="prof-examples">
              <div className="prof-ex-h">Or try a sample profile</div>
              <div className="prof-ex-grid">
                {EXAMPLES.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    className="prof-ex-card"
                    onClick={() => applyExample(ex)}
                  >
                    <b>
                      <FlagImg code={ex.p.citizenship} />
                      <span>{ex.name}</span>
                    </b>
                    <span>{ex.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="prof-foot-note">
            Your profile is saved in this browser only. Information only — not legal, tax or
            financial advice.
          </p>
        </div>
      </section>
    </div>
  );
}
