import React, { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";

export function Header() {
  const {
    view,
    setView,
    setEditField,
    setCoverage,
    profileComplete,
    showAdmin,
    setLockOpen,
  } = useApp();

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navigate = (nextView) => {
    if (nextView === "explore" && !profileComplete) {
      setLockOpen(true);
      return;
    }
    setView(nextView);
    if (nextView === "profile") setEditField(null);
    if (nextView === "data") setCoverage(null);
    window.scrollTo(0, 0);
  };

  const isSeamless =
    view === "home" || view === "explore" || view === "world" || view === "profile";

  return (
    <header
      className={`top${isSeamless ? " is-home" : ""}${scrolled ? " is-scrolled" : ""}`}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="top-inner">
        <button
          type="button"
          className="brand"
          onClick={() => navigate("home")}
        >
          <span className="brand-mark" aria-hidden="true">
            <img
              src="/logo.png"
              alt=""
              className="brand-logo"
              width="32"
              height="32"
            />
          </span>
          <span className="brand-text">
            <span className="brand-name">
              Global Investment Explorer
              {showAdmin && <span className="adminbadge">ADMIN</span>}
            </span>
            <small>Cross-border investing, made clear</small>
          </span>
        </button>

        <nav className="views" aria-label="Main">
          <div className="nav-links">
            <button
              type="button"
              className={`nav-link${view === "home" ? " on" : ""}`}
              aria-current={view === "home" ? "page" : undefined}
              onClick={() => navigate("home")}
            >
              Home
            </button>
            <button
              type="button"
              className={`nav-link${view === "explore" || view === "results" ? " on" : ""}${
                !profileComplete ? " locked" : ""
              }`}
              aria-current={view === "explore" || view === "results" ? "page" : undefined}
              aria-disabled={!profileComplete ? "true" : "false"}
              title={!profileComplete ? "Complete your profile to unlock Explore" : undefined}
              onClick={() => navigate("explore")}
            >
              {!profileComplete && (
                <svg
                  className="lock-i"
                  viewBox="0 0 24 24"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              )}
              Explore
            </button>
            <button
              type="button"
              className={`nav-link${view === "world" ? " on" : ""}`}
              aria-current={view === "world" ? "page" : undefined}
              onClick={() => navigate("world")}
            >
              World
            </button>
            {showAdmin && (
              <button
                type="button"
                className={`nav-link${view === "data" ? " on" : ""}`}
                aria-current={view === "data" ? "page" : undefined}
                onClick={() => navigate("data")}
              >
                Data
              </button>
            )}
          </div>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className={`nav-icon-btn${view === "profile" ? " on" : ""}`}
            aria-label={profileComplete ? "My profile" : "My profile (setup required)"}
            aria-current={view === "profile" ? "page" : undefined}
            title={profileComplete ? "My profile" : "Set up your profile"}
            onClick={() => navigate("profile")}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9.5" />
              <circle cx="12" cy="9.5" r="3" />
              <path d="M6.8 18.2a6 6 0 0 1 10.4 0" />
            </svg>
            <span className="nav-icon-label">Profile</span>
          </button>
        </div>
      </div>
    </header>
  );
}
