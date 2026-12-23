import React from "react";
import { useApp } from "../../context/AppContext";
import { COUNTRIES, CURRENCY_CHOICES } from "../../data/countries";
import { PROFILE_DEFAULTS, RISK_MIX } from "../../data/glossary";
import { clone, cname, money, num } from "../../utils/formatters";
import { getHomeCurrency } from "../../utils/ruleEngine";
import { FlagImg } from "../common/FlagImg";
import { Tip } from "../common/Tip";
import { MultiCountryPicker } from "./CountryPicker";
import { NotifyCard } from "./NotifyCard";

export function ProfileSummaryText() {
  const { profile, docs } = useApp();
  const st = { pr: "permanent resident", visa: "on a visa" }[profile.originStatus];
  const hc = getHomeCurrency(profile, docs) || "USD";

  return (
    <span>
      <FlagImg code={profile.citizenship} /> Citizen of{" "}
      <b>{cname(profile.citizenship)}</b>
      {profile.citizenship2 ? (
        <>
          {" "}
          + <FlagImg code={profile.citizenship2} /> {cname(profile.citizenship2)}
        </>
      ) : null}{" "}
      · lives in <FlagImg code={profile.origin} /> <b>{cname(profile.origin)}</b>
      {st ? ` (${st})` : ""}
      {profile.originRes === "resident"
        ? " · pays tax there"
        : profile.originRes === "nonresident"
        ? " · not a tax resident there"
        : ""}
      {profile.prCountries.length > 0 && (
        <>
          {" "}
          · residence in{" "}
          {profile.prCountries.map((c, idx) => (
            <React.Fragment key={c}>
              {idx > 0 ? ", " : ""}
              <FlagImg code={c} /> {cname(c)}
            </React.Fragment>
          ))}
        </>
      )}
      {profile.diasporaCountries.length > 0 && (
        <>
          {" "}
          · overseas-citizen card:{" "}
          {profile.diasporaCountries.map((c, idx) => (
            <React.Fragment key={c}>
              {idx > 0 ? ", " : ""}
              <FlagImg code={c} /> {cname(c)}
            </React.Fragment>
          ))}
        </>
      )}
      {profile.budget && num(profile.budget) > 0
        ? ` · plans to invest ${money(num(profile.budget), hc)}`
        : ""}
    </span>
  );
}

export function ProfileSummary() {
  const {
    profile,
    updateProfile,
    profileComplete,
    editField,
    setEditField,
    setWizardMode,
    setPstep,
    setView,
    resetProp,
    docs,
    showToast,
  } = useApp();

  const originName = cname(profile.origin);
  const hc = getHomeCurrency(profile, docs) || "USD";

  const statusLabel =
    { citizen: "Citizen", pr: "Permanent resident", visa: "On a visa" }[
      profile.originStatus
    ] || <span className="muted">Not set</span>;

  const taxLabel = {
    resident: "Yes, I pay tax there",
    nonresident: "No",
    unsure: "Not sure",
  }[profile.originRes];

  const missingPass = !profile.citizenship;

  const toggleMulti = (field, code) => {
    updateProfile((prev) => {
      const arr = prev[field] || [];
      return {
        ...prev,
        [field]: arr.includes(code) ? arr.filter((x) => x !== code) : [...arr, code],
      };
    });
  };

  const renderCountryList = (list) =>
    list.length > 0 ? (
      list.map((c, i) => (
        <React.Fragment key={c}>
          {i > 0 ? ", " : ""}
          <FlagImg code={c} /> {cname(c)}
        </React.Fragment>
      ))
    ) : (
      <span className="muted">None</span>
    );

  const renderRow = (key, label, value, editor, opts = {}) => (
    <div
      key={key}
      className={`prof-row${editField === key ? " is-editing" : ""}${opts.warn ? " is-warn" : ""}`}
    >
      <div className="prof-row-k">{label}</div>
      <div className="prof-row-v">{editField === key ? editor : value}</div>
      <div>
        {opts.noEdit ? (
          <span className="small muted">{opts.noEdit}</span>
        ) : editField === key ? (
          <button
            type="button"
            className="prof-done-btn"
            onClick={() => {
              setEditField(null);
              showToast("Saved");
            }}
          >
            Done
          </button>
        ) : (
          <button
            type="button"
            className="prof-edit-btn"
            onClick={() => setEditField(key)}
          >
            Edit
          </button>
        )}
      </div>
    </div>
  );

  const countrySelect = (field, noneLabel) => (
    <select
      className="prof-select"
      value={profile[field]}
      onChange={(e) => {
        const val = e.target.value;
        updateProfile((prev) => {
          const next = { ...prev, [field]: val };
          if (field === "origin" && prev.originStatus === "citizen") {
            next.citizenship = val;
          }
          return next;
        });
        if (field === "origin") resetProp();
        setEditField(null);
        showToast("Saved");
      }}
    >
      {noneLabel && <option value="">{noneLabel}</option>}
      {COUNTRIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.name}
        </option>
      ))}
    </select>
  );

  const segControl = (field, options) => (
    <div className="prof-seg">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          className={profile[field] === v ? "is-on" : ""}
          onClick={() => {
            if (field === "originStatus") {
              updateProfile((prev) => {
                const cit =
                  v === "citizen"
                    ? prev.origin
                    : prev.citizenship === prev.origin
                    ? ""
                    : prev.citizenship;
                if (!cit) setEditField("citizenship");
                return { ...prev, originStatus: v, citizenship: cit };
              });
            } else {
              updateProfile({ [field]: v });
            }
          }}
        >
          {l}
        </button>
      ))}
    </div>
  );

  return (
    <div className="prof-page">
      <section className="prof-hero">
        <div className="prof-hero-in">
          <div className="prof-hero-top">
            <div>
              <h1 id="main-content" tabIndex={-1}>
                My profile
              </h1>
              <p className="prof-hero-sub">
                Used for every country you explore. Edit any line — changes save automatically.
              </p>
            </div>
            {profileComplete ? (
              <span className="prof-saved-inline">✓ Saved</span>
            ) : (
              <span className="prof-saved-inline is-warn">One detail missing</span>
            )}
          </div>
        </div>
      </section>

      <section className="prof-body">
        <div className="prof-wrap">
          <div className="prof-card">
            {renderRow(
              "origin",
              "Country I live in",
              <>
                <FlagImg code={profile.origin} /> <b>{originName}</b>
              </>,
              countrySelect("origin")
            )}

            {renderRow(
              "originStatus",
              "My status there",
              statusLabel,
              segControl("originStatus", [
                ["citizen", "Citizen"],
                ["pr", "Permanent resident"],
                ["visa", "On a visa"],
              ])
            )}

            {renderRow(
              "originRes",
              <>
                Pay tax there? <Tip term="tax resident" />
              </>,
              taxLabel,
              segControl("originRes", [
                ["resident", "Yes"],
                ["nonresident", "No"],
                ["unsure", "Not sure"],
              ])
            )}

            {profile.originStatus === "citizen"
              ? renderRow(
                  "citizenship",
                  "Passport",
                  <>
                    <FlagImg code={profile.citizenship} /> {cname(profile.citizenship)}
                  </>,
                  null,
                  { noEdit: "Same as residence" }
                )
              : renderRow(
                  "citizenship",
                  "Passport",
                  missingPass ? (
                    <span style={{ color: "var(--rest)" }}>Please choose your passport</span>
                  ) : (
                    <>
                      <FlagImg code={profile.citizenship} /> {cname(profile.citizenship)}
                    </>
                  ),
                  countrySelect("citizenship", "Choose…"),
                  { warn: missingPass }
                )}

            {renderRow(
              "citizenship2",
              "Second passport",
              profile.citizenship2 ? (
                <>
                  <FlagImg code={profile.citizenship2} /> {cname(profile.citizenship2)}
                </>
              ) : (
                <span className="muted">None</span>
              ),
              countrySelect("citizenship2", "None")
            )}

            {renderRow(
              "prCountries",
              "Residence permits elsewhere",
              renderCountryList(profile.prCountries),
              <MultiCountryPicker
                alwaysOpen
                selected={profile.prCountries}
                onToggle={(c) => toggleMulti("prCountries", c)}
                hint="e.g. US green card, UAE residence visa, Canadian PR"
              />
            )}

            {renderRow(
              "diasporaCountries",
              <>
                Overseas-citizen cards <Tip term="diaspora status" />
              </>,
              renderCountryList(profile.diasporaCountries),
              <MultiCountryPicker
                alwaysOpen
                selected={profile.diasporaCountries}
                onToggle={(c) => toggleMulti("diasporaCountries", c)}
                hint="e.g. India's OCI card"
              />
            )}

            {renderRow(
              "budget",
              "Amount I'd like to invest",
              profile.budget ? (
                <b>{money(num(profile.budget), hc) ?? profile.budget}</b>
              ) : (
                <span className="muted">Not set</span>
              ),
              <input
                type="number"
                min="0"
                className="prof-input"
                value={profile.budget}
                onChange={(e) => {
                  updateProfile({ budget: e.target.value });
                  resetProp();
                }}
                placeholder={`Amount in ${hc}`}
              />
            )}

            {renderRow(
              "risk",
              "Comfort with risk",
              <>
                {RISK_MIX[profile.risk || "balanced"].label}{" "}
                <span className="small muted">
                  — {RISK_MIX[profile.risk || "balanced"].desc}
                </span>
              </>,
              segControl(
                "risk",
                Object.entries(RISK_MIX).map(([k, v]) => [k, v.label])
              )
            )}

            {renderRow(
              "homeCur",
              "Show prices in",
              profile.homeCur === "AUTO"
                ? `My home currency (${originName})`
                : profile.homeCur,
              <select
                className="prof-select"
                value={profile.homeCur}
                onChange={(e) => {
                  updateProfile({ homeCur: e.target.value });
                  resetProp();
                  setEditField(null);
                  showToast("Saved");
                }}
              >
                <option value="AUTO">My home currency ({originName})</option>
                {CURRENCY_CHOICES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="prof-nav">
            <button
              type="button"
              className="prof-btn-back"
              onClick={() => {
                updateProfile(clone(PROFILE_DEFAULTS), true);
                setWizardMode(true);
                setPstep(0);
                setEditField(null);
                resetProp();
                window.scrollTo(0, 0);
              }}
            >
              Start over
            </button>
            <button
              type="button"
              className="prof-btn-next"
              disabled={!profileComplete}
              onClick={() => {
                setView("explore");
                window.scrollTo(0, 0);
              }}
            >
              Explore countries →
            </button>
          </div>

          <div className="prof-notify-wrap">
            <NotifyCard />
          </div>

          <p className="prof-foot-note">
            Your profile is saved in this browser only.
          </p>
        </div>
      </section>
    </div>
  );
}
