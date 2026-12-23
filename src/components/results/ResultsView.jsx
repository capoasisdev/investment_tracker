import React, { useRef } from "react";
import { useApp } from "../../context/AppContext";
import { ASSETS, STATUS, TABS } from "../../data/glossary";
import { cname } from "../../utils/formatters";
import { assessAll, bizAssess } from "../../utils/ruleEngine";
import { AssetIcons } from "../common/AssetIcons";
import { CountryHero, CountryToolbar } from "../common/CountryHero";
import { ProfileSummaryText } from "../profile/ProfileSummary";
import { BusinessView } from "./BusinessView";
import { CountryPairCard, NotResearchedCard } from "./CountryPairCard";
import { CountrySelector } from "./CountrySelector";
import { PlanCard } from "./PlanCard";
import { SnapshotCard } from "./SnapshotCard";
import { TabCalculator } from "./TabCalculator";
import { TabMarkets } from "./TabMarkets";
import { TabProperty } from "./TabProperty";
import { TabRules } from "./TabRules";
import { TabSources } from "./TabSources";
import { TabSummary } from "./TabSummary";
import { TopFiveCard } from "./TopFiveCard";

const INV_STATUS_TONE = {
  "s-ok": "is-ok",
  "s-cond": "is-cond",
  "s-appr": "is-appr",
  "s-rest": "is-rest",
  "s-unv": "is-unv",
};

function InlineStatusDot({ status }) {
  const meta = STATUS[status];
  const cls = INV_STATUS_TONE[meta?.c] || "is-unv";
  return (
    <span className={`inv-status ${cls}`}>
      <i aria-hidden="true" />
      <span>{meta?.plain || status}</span>
    </span>
  );
}

export function ResultsView() {
  const {
    profile,
    updateProfile,
    docs,
    jobs,
    anyLoading,
    isUncovered,
    assetChosen,
    setAssetChosen,
    isBiz,
    setIsBiz,
    tab,
    setTab,
    setView,
    setEditField,
    setPropState,
    setChat,
    setCopyText,
    ensureDoc,
  } = useApp();

  const detailsRef = useRef(null);
  const tabRefs = useRef([]);

  const AS = assessAll(profile, docs, anyLoading);
  const D = docs[`dest/${profile.dest}`]?.data;
  const activeJobs = Object.values(jobs).filter((j) => !j.path.startsWith("providers/"));

  const scrollToDetails = () => {
    requestAnimationFrame(() =>
      detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  };

  const setSituation = (field, val) => {
    updateProfile((prev) => {
      const next = { ...prev };
      if (field === "destRes") {
        next.destRes = val;
        next.visa = { ...prev.visa };
        if (val === "unsure") delete next.visa[prev.dest];
        else next.visa[prev.dest] = val;
      } else if (field === "diaspora") {
        next.diaspora = val;
        next.diasporaCountries = prev.diasporaCountries.filter((c) => c !== prev.dest);
        if (val === "yes") next.diasporaCountries.push(prev.dest);
      } else {
        next[field] = val;
      }
      return next;
    });
  };

  const selectAsset = (a) => {
    const first = !assetChosen || isBiz;
    setIsBiz(false);
    setChat(null);
    setCopyText(null);
    updateProfile({ asset: a });
    setAssetChosen(true);
    if (first) setTab("summary");
    ensureDoc("providers", profile.dest);
    if (first) scrollToDetails();
  };

  const selectBiz = () => {
    const first = !assetChosen || !isBiz;
    setIsBiz(true);
    setAssetChosen(true);
    setChat(null);
    setCopyText(null);
    ensureDoc("business", profile.dest);
    ensureDoc("bizout", profile.origin);
    ensureDoc("providers", profile.dest);
    if (first) scrollToDetails();
  };

  const handleOpenOption = (o) => {
    ensureDoc("providers", profile.dest);
    setIsBiz(false);
    updateProfile({ asset: o.asset });
    setAssetChosen(true);
    setTab(o.tab);
    if (o.id) {
      setPropState((s) => ({ ...s, compare: [], highlight: o.id }));
    }
    scrollToDetails();
  };

  const onTabKeyDown = (e, idx) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIdx = (idx + 1) % TABS.length;
      setTab(TABS[nextIdx][0]);
      tabRefs.current[nextIdx]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIdx = (idx - 1 + TABS.length) % TABS.length;
      setTab(TABS[prevIdx][0]);
      tabRefs.current[prevIdx]?.focus();
    }
  };

  return (
    <div className="res-page">
      <CountryToolbar />
      <CountryHero />

      {activeJobs.length > 0 && (
        <div className="res-jobs-band">
          <div className="res-in">
            <div className="card jobs">
              {activeJobs.map((j) => (
                <div key={j.path} className="job">
                  <div className="row">
                    <span className="spin" />
                    <b>{j.label}</b>
                    <span className="small muted">Loading…</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isUncovered(profile.dest) ? (
        <section className="res-lower-sec">
          <div className="res-in">
            <NotResearchedCard />
          </div>
        </section>
      ) : (
        <>
          <CountryPairCard
            asset={isBiz ? "business" : assetChosen ? profile.asset : null}
          />
          <SnapshotCard />
          <TopFiveCard onOpenOption={handleOpenOption} />
          <PlanCard />

          <section className="res-lower-sec" aria-labelledby="inv-heading">
            <div className="res-in">
              <div className="inv-head">
                <div>
                  <h2 id="inv-heading" className="sect">Where do you want to invest?</h2>
                </div>

                <div className="inv-sit">
                  {profile.citizenship !== profile.dest && profile.citizenship2 !== profile.dest ? (
                    <label className="inv-sit-field" htmlFor="sit-dest-res">
                      <span>Visa / residence</span>
                      <select
                        id="sit-dest-res"
                        name="destRes"
                        className="res-select"
                        value={profile.destRes}
                        onChange={(e) => setSituation("destRes", e.target.value)}
                      >
                        <option value="none">None</option>
                        <option value="temporary">Temporary visa</option>
                        <option value="permanent">Permanent residence</option>
                        <option value="unsure">Not sure</option>
                      </select>
                    </label>
                  ) : (
                    <span className="inv-sit-note">Citizen of {cname(profile.dest)}</span>
                  )}

                  {D?.diasporaLabel && profile.citizenship !== profile.dest && (
                    <label className="inv-sit-field" htmlFor="sit-diaspora">
                      <span>{D.diasporaLabel}</span>
                      <select
                        id="sit-diaspora"
                        name="diaspora"
                        className="res-select"
                        value={profile.diaspora}
                        onChange={(e) => setSituation("diaspora", e.target.value)}
                      >
                        <option value="no">No</option>
                        <option value="yes">Yes</option>
                      </select>
                    </label>
                  )}
                </div>
              </div>

              <div className="inv-grid" role="group" aria-label="Investment type">
                {Object.keys(ASSETS).map((a) => {
                  const active = assetChosen && !isBiz && a === profile.asset;
                  return (
                    <button
                      key={a}
                      type="button"
                      className={`inv-card${active ? " is-on" : ""}`}
                      aria-pressed={active}
                      onClick={() => selectAsset(a)}
                    >
                      <span className="inv-card-top">
                        <span className="inv-ico" aria-hidden="true">{AssetIcons[a]}</span>
                        <svg
                          className="inv-arr"
                          width="15"
                          height="15"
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
                      </span>
                      <span className="inv-name">{ASSETS[a].name}</span>
                      <span className="inv-blurb">{ASSETS[a].blurb}</span>
                      <span className="inv-foot">
                        <InlineStatusDot status={AS[a].overall} />
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  className={`inv-card${isBiz ? " is-on" : ""}`}
                  aria-pressed={isBiz}
                  onClick={selectBiz}
                >
                  <span className="inv-card-top">
                    <span className="inv-ico" aria-hidden="true">{AssetIcons.business}</span>
                    <svg
                      className="inv-arr"
                      width="15"
                      height="15"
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
                  </span>
                  <span className="inv-name">Start a business</span>
                  <span className="inv-blurb">Company types, capital &amp; rules</span>
                  <span className="inv-foot">
                    {docs[`business/${profile.dest}`]?.data ? (
                      <InlineStatusDot status={bizAssess(profile, docs, anyLoading).overall} />
                    ) : (
                      <span className="inv-hint">View requirements</span>
                    )}
                  </span>
                </button>
              </div>

              {!assetChosen ? (
                <p className="inv-empty">
                  Choose an option above to inspect rules, sample prices, and a step-by-step guide.
                </p>
              ) : isBiz ? (
                <div ref={detailsRef} id="details" className="inv-details">
                  <BusinessView />
                </div>
              ) : (
                <div ref={detailsRef} id="details" className="inv-details">
                  <div className="inv-tabs-bar">
                    <div className="tabs inv-tabs" role="tablist" aria-label="Destination research details">
                      {TABS.map(([k, l], idx) => (
                        <button
                          key={k}
                          ref={(el) => (tabRefs.current[idx] = el)}
                          type="button"
                          role="tab"
                          id={`tab-${k}`}
                          aria-selected={tab === k}
                          className={tab === k ? "on" : ""}
                          onClick={() => setTab(k)}
                          onKeyDown={(e) => onTabKeyDown(e, idx)}
                        >
                          {l}
                        </button>
                      ))}
                    </div>

                    {profile.asset === "property" && (
                      <label className="inv-sit-field" htmlFor="sit-prop-cat">
                        <span>Property type</span>
                        <select
                          id="sit-prop-cat"
                          name="propCategory"
                          className="res-select"
                          value={profile.propCategory}
                          onChange={(e) => setSituation("propCategory", e.target.value)}
                        >
                          <option value="residential">Home</option>
                          <option value="commercial">Shop / office</option>
                          <option value="agricultural">Farm land</option>
                          <option value="unsure">Not sure</option>
                        </select>
                      </label>
                    )}
                  </div>

                  <div role="tabpanel" aria-labelledby={`tab-${tab}`}>
                    {tab === "summary" && <TabSummary />}
                    {tab === "rules" && <TabRules />}
                    {tab === "property" && <TabProperty />}
                    {tab === "markets" && <TabMarkets />}
                    {tab === "calculator" && <TabCalculator />}
                    {tab === "sources" && <TabSources />}
                  </div>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
