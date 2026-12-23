import React from "react";
import { useApp } from "../../context/AppContext";

export function ProfileGateBar() {
  const { profileComplete, view, setView, setEditField } = useApp();
  // Home already presents a clear profile setup CTA; avoid stacking two banners.
  if (profileComplete || view === "profile" || view === "home") return null;

  return (
    <div className="gatebar" role="region" aria-label="Profile setup reminder">
      <div className="gb-in">
        <span className="gb-dot" aria-hidden="true" />
        <p>
          Showing general macro data. <b>Set up your profile</b> (about 1 minute) to unlock
          country rules tailored to your passport and residence.
        </p>
        <button
          type="button"
          className="btn sm primary"
          onClick={() => {
            setView("profile");
            setEditField(null);
            window.scrollTo(0, 0);
          }}
        >
          Set up profile →
        </button>
      </div>
    </div>
  );
}
