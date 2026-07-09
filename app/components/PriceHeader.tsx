"use client";

import { AnalyzeResponse } from "@/lib/types";
import { p } from "@/lib/format";

export default function PriceHeader({ data }: { data: AnalyzeResponse }) {
  const { ticker, price, change, pctChg, longName, ccy, isIdr } = data;
  const up = change >= 0;
  const chgColor = up ? "var(--teal)" : "var(--bear)";
  const arrow = up ? "▲" : "▼";

  return (
    <div className="price-row">
      <span className="price-ticker">{ticker}</span>
      {isIdr && <span className="idx-badge">IDX · INDONESIA</span>}
      <span className="price-value">{p(price, ccy, isIdr)}</span>
      <span className="price-change" style={{ color: chgColor }}>
        {arrow} {p(Math.abs(change), ccy, isIdr)} ({Math.abs(pctChg).toFixed(2)}%)
      </span>
      <span className="price-name">{longName}</span>
    </div>
  );
}
