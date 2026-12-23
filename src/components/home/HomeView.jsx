import React, { useEffect, useRef } from "react";
import { useApp } from "../../context/AppContext";
import { cname, pct } from "../../utils/formatters";
import { FlagImg } from "../common/FlagImg";
import { InteractiveGlobe } from "./InteractiveGlobe";

const HOME_DEST = ["AE", "GB", "US", "SG", "AU", "CA", "DE", "NZ"];

const DEST_LABEL = {
  AE: "UAE",
  GB: "UK",
  US: "USA",
};

const destName = (c) => DEST_LABEL[c] || cname(c);

const FEATURE_ICONS = {
  eligibility: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
  bilateral: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h16" />
      <path d="M16 4l4 4-4 4" />
      <path d="M20 16H4" />
      <path d="M8 12l-4 4 4 4" />
    </svg>
  ),
  rates: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10l9-6 9 6" />
      <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
      <path d="M3 20h18" />
    </svg>
  ),
  property: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M9.5 20v-6h5v6" />
    </svg>
  ),
  projections: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M7.5 15l3.5-4 3.5 2.5 4.5-6" />
    </svg>
  ),
  tax: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3.5" />
    </svg>
  ),
};

const FEATURES = [
  {
    icon: "eligibility",
    title: "Can I invest here?",
    desc: "A clear yes, no, or 'with conditions' verdict based on your citizenship, residency status, and visa.",
    tags: ["Property", "Shares", "Deposits", "Business"],
  },
  {
    icon: "bilateral",
    title: "Country-to-country rules",
    desc: "Restrictions that apply because of where you come from — such as India and Pakistan — surfaced first with official citations.",
    tags: ["Treaties", "Visas", "Restrictions"],
  },
  {
    icon: "rates",
    title: "Rates and loans",
    desc: "Central-bank policy rate, bank deposit yields, and home, car, and personal loan rates — each stamped with its effective date.",
    tags: ["Policy", "Deposits", "Mortgages"],
  },
  {
    icon: "property",
    title: "Property and rental yields",
    desc: "Typical purchase prices and rents by city, paired with a yield calculator modeling vacancy, running costs, and loans.",
    tags: ["City prices", "Net yield", "Loan scenarios"],
  },
  {
    icon: "projections",
    title: "Projections you can follow",
    desc: "Safe, Balanced, and Growth plans tailored to your amount, with every projected return explained transparently line by line.",
    tags: ["Safe", "Balanced", "Growth"],
  },
  {
    icon: "tax",
    title: "Taxes and moving money",
    desc: "Withholding taxes, outbound remittance limits, and home-country reporting obligations with clear steps to follow.",
    tags: ["Withholding", "Remittance", "Reporting"],
  },
];

const FAQS = [
  [
    "Is it free?",
    "Yes. Answer a few questions about where you live and your citizenship, then explore any country as often as you like. No sign-up is needed.",
  ],
  [
    "Is this financial advice?",
    "No. It's research to help you ask the right questions. We are not a registered investment adviser — check with a licensed adviser, your bank or a lawyer before investing.",
  ],
  [
    "Where does the data come from?",
    "Central banks, tax authorities, securities regulators, the World Bank and other official sources. Every figure shows its date, and anything not yet checked against an official source is marked.",
  ],
  [
    "How up to date is it?",
    "Exchange rates and country research are updated once a day, a few countries at a time. Older figures are clearly marked as outdated until they're refreshed.",
  ],
  [
    "Which countries are covered?",
    "You can explore all 195 countries. Some are researched in more depth than others; where we don't have a figure, we say 'Data not available' instead of guessing.",
  ],
  [
    "What happens to my details?",
    "Your profile answers stay in your own browser. If you choose to get update emails, we store your email, your name if you give it, and the country you live in — seen only by the site's owner, never sold, and you can delete them any time from My profile.",
  ],
];

const TRUST_SOURCES = [
  ["Central banks", "Policy & lending rates"],
  ["Tax authorities", "Withholding & treaties"],
  ["Securities regulators", "Foreign ownership rules"],
  ["World Bank", "Macro indicators"],
  ["Reserve Bank of India", "Remittance & FEMA"],
  ["US Internal Revenue Service", "W-8BEN & US tax"],
  ["State Bank of Pakistan", "Cross-border rules"],
  ["NYU Stern country risk data", "Equity risk premiums"],
];

export function HomeView() {
  const {
    profile,
    profileComplete,
    docs,
    loadDoc,
    shapes,
    loadShapes,
    setView,
    setEditField,
    openFromHome,
  } = useApp();

  const siteRef = useRef(null);
  const spotsRef = useRef(null);
  const spotsPausedRef = useRef(false);

  useEffect(() => {
    const root = siteRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll("[data-reveal]"));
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
      { threshold: 0.01, rootMargin: "0px 0px -2% 0px" }
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    loadShapes();
    HOME_DEST.forEach((c) => {
      if (!docs[`countries/${c}`]) {
        loadDoc(`countries/${c}`);
      }
    });
  }, [docs, loadDoc, loadShapes]);

  const startApp = () => {
    setView(profileComplete ? "explore" : "profile");
    setEditField(null);
    window.scrollTo(0, 0);
  };

  const getSpotStep = (sc) => {
    const first = sc.querySelector(".spot");
    if (!first) return 280;
    const cs = window.getComputedStyle(sc);
    const gap = parseFloat(cs.columnGap || cs.gap || "18") || 18;
    return first.getBoundingClientRect().width + gap;
  };

  const scrollSpots = (dir) => {
    const sc = spotsRef.current;
    if (!sc) return;
    const step = getSpotStep(sc);
    const maxScroll = sc.scrollWidth - sc.clientWidth;
    if (dir > 0 && sc.scrollLeft >= maxScroll - 4) {
      sc.scrollTo({ left: 0, behavior: "smooth" });
    } else if (dir < 0 && sc.scrollLeft <= 4) {
      sc.scrollTo({ left: maxScroll, behavior: "smooth" });
    } else {
      sc.scrollBy({ left: dir * step, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const sc = spotsRef.current;
    if (!sc) return;

    let visible = false;
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting;
            },
            { threshold: 0.1 }
          )
        : null;
    if (io) io.observe(sc);
    else visible = true;

    const id = window.setInterval(() => {
      if (visible && !spotsPausedRef.current) scrollSpots(1);
    }, 3500);
    return () => {
      io?.disconnect();
      window.clearInterval(id);
    };
  }, []);

  const originCode = profile.origin || "IN";

  return (
    <div className="site" ref={siteRef}>
      <div className="h-above-fold h-anim-hero">
        <div className="h-glass-sheen" aria-hidden="true" />
        <section className="h-hero">
          <div className="h-hero-inner">
            <div className="h-copy">
              <h1 className="h-title">
                <span className="h-line">
                  <span className="h-line-in" style={{ "--d": "0.10s" }}>
                    Invest across borders
                  </span>
                </span>
                <span className="h-line">
                  <span className="h-line-in" style={{ "--d": "0.20s" }}>
                    with the rules already
                  </span>
                </span>
                <span className="h-line">
                  <span className="h-line-in" style={{ "--d": "0.30s" }}>
                    worked out
                  </span>
                </span>
              </h1>

              <p className="h-lead">
                Rules, interest rates, taxes and property yields tailored to where you live and the
                passport you hold.
              </p>

              <div className="h-cta">
                <button type="button" className="hero-btn-primary" onClick={startApp}>
                  <span className="hero-btn-primary-in">
                    <svg
                      className="hero-btn-ico"
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="9.5" />
                      <path d="M9.5 12h5" />
                      <path d="M12.5 9.5L15 12l-2.5 2.5" />
                    </svg>
                    <span>
                      {profileComplete ? "Continue exploring" : "Set up my profile"}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="hero-btn-secondary"
                  onClick={() => {
                    setView("world");
                    window.scrollTo(0, 0);
                  }}
                >
                  Explore world data
                </button>
              </div>
            </div>

            <div className="h-visual">
              <InteractiveGlobe origin={originCode} docs={docs} />
            </div>
          </div>
        </section>

        <div className="h-meta-row">
          <ul className="h-meta" aria-label="Key details">
            {!profileComplete ? (
              <>
                <li>3 quick questions (~1 min)</li>
                <li>Saved in your browser only</li>
                <li>Free</li>
                <li>Not financial advice</li>
              </>
            ) : (
              <>
                <li>Personalized for {cname(originCode)}</li>
                <li>Free</li>
                <li>Not financial advice</li>
              </>
            )}
          </ul>
        </div>

        <section className="h-stats-sec" aria-label="At a glance">
          <div className="h-stats">
            <div style={{ "--si": 0 }}>
              <b className="h-stat-mask">
                <span>195</span>
              </b>
              <span>countries covered worldwide · official-source research</span>
            </div>
            <div style={{ "--si": 1 }}>
              <b className="h-stat-mask">
                <span>5</span>
              </b>
              <span>asset classes: property, shares, bonds, deposits, business</span>
            </div>
            <div style={{ "--si": 2 }}>
              <b className="h-stat-mask">
                <span>Daily</span>
              </b>
              <span>rates and research snapshots refreshed</span>
            </div>
            <div style={{ "--si": 3 }}>
              <b className="h-stat-mask">
                <span>Cited</span>
              </b>
              <span>every figure shows its date and source</span>
            </div>
          </div>
        </section>
      </div>

      <section className="h-sec h-how-sec" data-reveal="how">
        <div className="h-sec-head">
          <h2>How it works</h2>
          <p className="h-sec-sub">
            From your personal situation to a sourced, country-by-country investment brief in three
            steps.
          </p>
        </div>

        <div className="steps">
          {/* Step 01 */}
          <article className="step">
            <div className="step-viz" aria-hidden="true">
              <div className="viz-card">
                <div className="viz-head">
                  <span>Your investor profile</span>
                  <span className="viz-meta">~1 min</span>
                </div>
                <div className="viz-row">
                  <span className="viz-k">Living in</span>
                  <span className="viz-v">
                    <FlagImg code={originCode} />
                    <span>{cname(originCode)}</span>
                  </span>
                </div>
                <div className="viz-row">
                  <span className="viz-k">Citizenship</span>
                  <span className="viz-v">
                    <FlagImg code={originCode} />
                    <span>{cname(originCode)}</span>
                  </span>
                </div>
                <div className="viz-row">
                  <span className="viz-k">Status</span>
                  <span className="viz-v">Citizen</span>
                </div>
              </div>
              <div className="viz-foot">Stored locally in your browser · edit anytime</div>
            </div>

            <div className="step-body">
              <div className="step-title-row">
                <h3>
                  <span className="step-num">01</span>
                  Complete Profile
                </h3>
                <span className="req-tag">Required first</span>
              </div>
              <p>
                Tell us where you live, your citizenship, and any residency or visa. You only do
                this once — every rule is then filtered specifically for you.
              </p>
              <ul className="step-list">
                <li>Matches bilateral tax treaties &amp; remittance limits</li>
                <li>Flags nationality-specific restrictions automatically</li>
              </ul>
            </div>
          </article>

          <span className="step-arrow" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="M13 6l6 6-6 6" />
            </svg>
          </span>

          {/* Step 02 */}
          <article className="step">
            <div className="step-viz" aria-hidden="true">
              <div className="viz-card">
                <div className="viz-search">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                  <span>Search 195 countries...</span>
                </div>
                {["AE", "US", "PT"].map((code) => {
                  const rate = docs?.[`countries/${code}`]?.data?.policyRate?.rate;
                  return (
                    <div key={code} className="viz-row">
                      <span className="viz-v">
                        <FlagImg code={code} />
                        <span>{code === "AE" ? "UAE" : cname(code)}</span>
                      </span>
                      <span className="viz-rate num">
                        {rate != null ? `${pct(rate, 2)}` : "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="viz-foot">Policy rates shown from official central banks</div>
            </div>

            <div className="step-body">
              <div className="step-title-row">
                <h3>
                  <span className="step-num">02</span>
                  Pick any country
                </h3>
              </div>
              <p>
                Choose any of 195 markets to compare central-bank rates, currencies, lending costs,
                property yields, and foreign-investor rules.
              </p>
              <ul className="step-list">
                <li>Live FX conversion and local market snapshots</li>
                <li>Every figure stamped with its source &amp; date</li>
              </ul>
            </div>
          </article>

          <span className="step-arrow" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="M13 6l6 6-6 6" />
            </svg>
          </span>

          {/* Step 03 */}
          <article className="step">
            <div className="step-viz" aria-hidden="true">
              <div className="viz-card">
                <div className="viz-head">
                  <span>Verdict overview</span>
                  <span className="viz-meta">Cited</span>
                </div>
                <div className="viz-row">
                  <span className="viz-k">Property</span>
                  <span className="viz-status is-ok">
                    <i />
                    Allowed
                  </span>
                </div>
                <div className="viz-row">
                  <span className="viz-k">Shares &amp; ETFs</span>
                  <span className="viz-status is-cond">
                    <i />
                    With conditions
                  </span>
                </div>
                <div className="viz-row">
                  <span className="viz-k">Bank deposits</span>
                  <span className="viz-status is-ok">
                    <i />
                    Allowed
                  </span>
                </div>
              </div>
              <div className="viz-foot">Tax treaties · Documents · Step-by-step plan</div>
            </div>

            <div className="step-body">
              <div className="step-title-row">
                <h3>
                  <span className="step-num">03</span>
                  Get a clear answer
                </h3>
              </div>
              <p>
                No legal jargon — see a direct yes, no, or conditional verdict across five asset
                classes, complete with practical next steps.
              </p>
              <ul className="step-list">
                <li>Withholding tax &amp; reporting checklist at home</li>
                <li>Rental yield calculator and allocation plans</li>
              </ul>
            </div>
          </article>
        </div>
      </section>

      <section className="h-sec h-alt h-feat-sec" data-reveal="feat">
        <div className="h-sec-head">
          <h2>Everything you need before you invest abroad</h2>
          <p className="h-sec-sub">
            Every decision factor across eligibility, rates, yields, taxes, and moving money in one
            calm brief.
          </p>
        </div>

        <div className="feat">
          {FEATURES.map((f, i) => (
            <article key={f.icon} className="ft">
              <div className="ft-top">
                <span className="ft-i" aria-hidden="true">
                  {FEATURE_ICONS[f.icon]}
                </span>
                <span className="ft-idx">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <ul className="ft-tags" aria-label={`${f.title} covers`}>
                {f.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="h-sec h-spots-sec" data-reveal="spots">
        <div className="sec-h">
          <h2>Popular destinations</h2>
          <button
            type="button"
            className="btn ghost-l"
            onClick={() => {
              setView("world");
              window.scrollTo(0, 0);
            }}
          >
            All 195 countries →
          </button>
        </div>

        <div
          className="spots"
          ref={spotsRef}
          onMouseEnter={() => {
            spotsPausedRef.current = true;
          }}
          onMouseLeave={() => {
            spotsPausedRef.current = false;
          }}
          onFocus={() => {
            spotsPausedRef.current = true;
          }}
          onBlur={() => {
            spotsPausedRef.current = false;
          }}
        >
          {HOME_DEST.map((c) => {
            const C = docs[`countries/${c}`]?.data;
            const label = destName(c);
            const rows = C
              ? [
                ["Currency", C.currency.code],
                [
                  "Central bank rate",
                  C.policyRate.rate != null ? pct(C.policyRate.rate, 2) : null,
                ],
                [
                  "Home loans",
                  C.loans?.home?.rate != null ? pct(C.loans.home.rate, 2) : null,
                ],
              ]
              : [];
            return (
              <article
                key={c}
                className="spot"
                onClick={() => openFromHome(c)}
              >
                <div className="spot-flag">
                  <img
                    src={`/flags/${c.toLowerCase()}.svg`}
                    alt={`${cname(c)} flag`}
                    decoding="async"
                  />
                </div>
                <div className="spot-body">
                  <h3>{label}</h3>
                  {rows.length > 0 ? (
                    <>
                      <dl>
                        {rows.map(([k, v]) => (
                          <div key={k}>
                            <dt>{k}</dt>
                            <dd className="num">
                              {v ?? <span className="na">Data not available</span>}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <p className="spot-asof">
                        {C.policyRate.asOf ? `Rates as of ${C.policyRate.asOf}` : ""}
                      </p>
                    </>
                  ) : (
                    <p className="spot-asof">Figures load when you open it.</p>
                  )}
                  <button
                    type="button"
                    className="spot-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      openFromHome(c);
                    }}
                  >
                    <span>Explore {label}</span>
                    <svg className="spot-btn-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14" />
                      <path d="M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div
          className="spot-nav"
          onMouseEnter={() => {
            spotsPausedRef.current = true;
          }}
          onMouseLeave={() => {
            spotsPausedRef.current = false;
          }}
        >
          <button
            type="button"
            className="spot-arrow"
            aria-label="Previous destination"
            onClick={() => scrollSpots(-1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            className="spot-arrow"
            aria-label="Next destination"
            onClick={() => scrollSpots(1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </section>

      <section className="h-sec h-alt h-trust-sec" data-reveal="trust">
        <div className="h-trust">
          <div className="h-trust-copy">
            <h2>Built on official sources</h2>
            <p>
              Every number shows where it came from and when. Rules found only in news reports are
              flagged as unconfirmed, and missing figures say &ldquo;Data not available&rdquo; —
              never a guess.
            </p>
            <ul className="h-trust-notes">
              <li>Primary citations</li>
              <li>Effective dates shown</li>
              <li>No guessed values</li>
            </ul>
          </div>
          <ul className="srcs">
            {TRUST_SOURCES.map(([name, role], i) => (
              <li key={name}>
                <span className="src-idx">{String(i + 1).padStart(2, "0")}</span>
                <span className="src-body">
                  <span className="src-name">{name}</span>
                  <span className="src-role">{role}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="h-sec h-faq-sec" data-reveal="faq">
        <div className="h-faq-grid">
          <div className="h-faq-head">
            <h2>Questions</h2>
            <p>
              Straight answers on pricing, sources, privacy, and how country data is kept current.
            </p>
          </div>
          <div className="h-faq-list">
            {FAQS.map(([q, a]) => (
              <details key={q}>
                <summary>
                  <span>{q}</span>
                  <span className="faq-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M12 5v14" />
                      <path d="M5 12h14" />
                    </svg>
                  </span>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="h-final" data-reveal="final">
        <div className="h-final-sheen" aria-hidden="true" />
        <div className="h-final-in">
          <h2>Find out what you can invest in — in any country</h2>
          <p className="h-final-sub">
            {profileComplete
              ? "Clear rules, central-bank rates, yields, and tax treaties — tailored to your profile across 195 countries."
              : "Start with My profile — it takes a minute and tailors every rule, rate, and tax check to you."}
          </p>
          <div className="h-final-cta">
            <button type="button" className="final-btn-primary" onClick={startApp}>
              <span className="final-btn-primary-in">
                <svg
                  className="hero-btn-ico"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9.5" />
                  <path d="M9.5 12h5" />
                  <path d="M12.5 9.5L15 12l-2.5 2.5" />
                </svg>
                <span>{profileComplete ? "Continue exploring" : "Fill my profile to start"}</span>
              </span>
            </button>
            <button
              type="button"
              className="final-btn-secondary"
              onClick={() => {
                setView("world");
                window.scrollTo(0, 0);
              }}
            >
              Explore world data
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
