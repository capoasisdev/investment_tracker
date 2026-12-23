import React, { useEffect, useRef } from "react";
import { useApp } from "../../context/AppContext";

export function TooltipPopover() {
  const { tipState, closeTip } = useApp();
  const boxRef = useRef(null);

  useEffect(() => {
    if (!tipState) return;
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target) && !e.target.closest(".tip")) {
        closeTip();
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") closeTip();
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [closeTip, tipState]);

  if (!tipState) return null;

  const title = tipState.term[0].toUpperCase() + tipState.term.slice(1);

  return (
    <div
      ref={boxRef}
      className="tipbox"
      role="dialog"
      aria-label={title}
      style={{ top: `${tipState.top}px`, left: `${tipState.left}px` }}
    >
      <div className="tipbox-h">
        <strong>{title}</strong>
        <button
          type="button"
          className="tipbox-close"
          onClick={closeTip}
          aria-label="Close definition"
        >
          ×
        </button>
      </div>
      <p>{tipState.def}</p>
    </div>
  );
}

export function Toast() {
  const { toastMsg } = useApp();
  return (
    <div className={`toast${toastMsg ? " on" : ""}`} role="status" aria-live="polite">
      {toastMsg}
    </div>
  );
}
