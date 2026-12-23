import React from "react";
import { useApp } from "../../context/AppContext";

export function Footer() {
  const { setView, setEditField, profileComplete, showAdmin, toggleAdminSandbox } = useApp();

  const go = (nextView) => {
    setView(nextView);
    if (nextView === "profile") setEditField(null);
    window.scrollTo(0, 0);
  };

  return (
    <footer className="sitefoot">
      <div className="sf-in">
        <div className="sf-brand">
          <div className="sf-logo-row">
            <img src="/logo-white.png" alt="" className="sf-logo" width="30" height="30" />
            <span className="sf-brand-name">Global Investment Explorer</span>
          </div>
          <p className="sf-tagline">Cross-border investing, made clear</p>
          <p className="sf-desc">
            Official-source investment research across 195 countries — rates, rules, taxes, and
            property yields in one calm brief.
          </p>
        </div>

        <nav aria-label="Footer">
          <b className="sf-col-h">Explore</b>
          <button type="button" className="linkbtn" onClick={() => go("home")}>
            Home
          </button>
          <button
            type="button"
            className="linkbtn"
            onClick={() => go(profileComplete ? "explore" : "profile")}
          >
            Explore countries
          </button>
          <button type="button" className="linkbtn" onClick={() => go("world")}>
            World overview
          </button>
          <button type="button" className="linkbtn" onClick={() => go("profile")}>
            My profile
          </button>
          <button type="button" className="linkbtn" onClick={toggleAdminSandbox}>
            {showAdmin ? "Exit Data & Sandbox" : "Data & Sandbox"}
          </button>
        </nav>

        <div className="sf-legal">
          <b className="sf-col-h">Important</b>
          <p>
            Information only — not legal, tax or financial advice. We are not a registered
            investment adviser. Rules and rates change; check with a licensed adviser before
            investing.
          </p>
        </div>
      </div>
      <div className="sf-base">
        <div className="sf-base-in">
          <span>&copy; 2026 Global Investment Explorer</span>
          <span className="sf-base-meta">Information only | Not financial advice</span>
        </div>
      </div>
    </footer>
  );
}
