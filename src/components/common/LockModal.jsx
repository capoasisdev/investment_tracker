import React, { useEffect, useRef } from "react";
import { useApp } from "../../context/AppContext";

export function LockModal() {
  const { lockOpen, setLockOpen, setView, setEditField } = useApp();
  const dialogRef = useRef(null);
  const goRef = useRef(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (lockOpen && !dlg.open) {
      dlg.showModal();
      goRef.current?.focus();
    } else if (!lockOpen && dlg.open) {
      dlg.close();
    }
  }, [lockOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="lockmsg"
      aria-labelledby="lockmsg-h"
      onCancel={(e) => {
        e.preventDefault();
        setLockOpen(false);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) setLockOpen(false);
      }}
    >
      <div className="lm-box">
        <span className="lm-i" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="26"
            height="26"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </span>
        <h2 id="lockmsg-h">Kindly complete your profile to explore this feature</h2>
        <p>
          Explore unlocks once you've told us where you live, your status there and the passport you
          hold. It takes about a minute, and it's how we show the rules that apply to you.
        </p>
        <div className="lm-btns">
          <button
            ref={goRef}
            type="button"
            className="btn primary big"
            onClick={() => {
              setLockOpen(false);
              setView("profile");
              setEditField(null);
              window.scrollTo(0, 0);
            }}
          >
            Complete my profile →
          </button>
          <button
            type="button"
            className="btn big"
            onClick={() => setLockOpen(false)}
          >
            Not now
          </button>
        </div>
      </div>
    </dialog>
  );
}
