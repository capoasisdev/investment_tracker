import React from "react";
import { STATUS } from "../../data/glossary";

export function StatusBadge({ status }) {
  const meta = STATUS[status];
  return (
    <span className={`badge ${meta ? meta.c : "s-unv"}`}>
      {meta?.plain || status}
    </span>
  );
}
