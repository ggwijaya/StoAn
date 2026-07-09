"use client";

import { AnalyzeResponse } from "@/lib/types";
import { p, big, fmtLarge } from "@/lib/format";

export default function MetricsGrid({ data }: { data: AnalyzeResponse }) {
  const { marketCap, yearHigh, yearLow, avgVol, ccy, isIdr } = data;
  const tiles: [string, string][] = [
    ["MKT CAP", big(marketCap, ccy, isIdr)],
    ["52W HIGH", p(yearHigh, ccy, isIdr)],
    ["52W LOW", p(yearLow, ccy, isIdr)],
    ["AVG VOL", fmtLarge(avgVol, "")], // share count — no currency prefix
  ];

  return (
    <div className="metrics-grid">
      {tiles.map(([label, value]) => (
        <div className="metric-tile" key={label}>
          <div className="m-label">{label}</div>
          <div className="m-value">{value}</div>
        </div>
      ))}
    </div>
  );
}
