import React from "react";
import { CMAP } from "../../data/countries";

export function FlagImg({ code, large = false }) {
  if (!code || code.length !== 2 || !CMAP[code]) return null;
  return (
    <img
      className={large ? "flg-lg" : "flg"}
      src={`/flags/${code.toLowerCase()}.svg`}
      alt=""
      loading="lazy"
      width={large ? 52 : 20}
      height={large ? 39 : 15}
    />
  );
}
