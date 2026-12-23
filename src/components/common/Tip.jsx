import React from "react";
import { useApp } from "../../context/AppContext";
import { GLOSSARY } from "../../data/glossary";

export function Tip({ term }) {
  const { openTip } = useApp();
  if (!GLOSSARY[term]) return null;

  return (
    <button
      type="button"
      className="tip"
      aria-label={`What is ${term}?`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openTip(term, e.currentTarget.getBoundingClientRect());
      }}
    >
      ?
    </button>
  );
}
