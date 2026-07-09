"use client";

import { AnalyzeResponse } from "@/lib/types";
import { fmt, p, pct } from "@/lib/format";

export default function FundamentalsTable({ data }: { data: AnalyzeResponse }) {
  const f = data.fundamentals;
  const { ccy, isIdr, price } = data;

  // P/E: fall back to price / trailingEps when trailingPE is missing
  let pe = fmt(f.peRatio, 2);
  if (pe === "N/A" && f.trailingEps && f.trailingEps !== 0 && price) {
    pe = fmt(price / f.trailingEps, 2);
  }

  // Yahoo returns debtToEquity as a percentage (145 => 1.45x)
  const deStr =
    f.debtToEquity !== null ? fmt(f.debtToEquity / 100, 2) : "N/A";

  const rows: [string, string][] = [
    ["P/E RATIO", pe],
    ["FWD P/E", fmt(f.fwdPe, 2)],
    ["PEG RATIO", fmt(f.pegRatio, 2)],
    ["P/S RATIO", fmt(f.priceToSales, 2)],
    ["P/B RATIO", fmt(f.priceToBook, 2)],
    ["EPS (TTM)", p(f.trailingEps, ccy, isIdr)],
    ["FWD EPS", p(f.forwardEps, ccy, isIdr)],
    ["REV GROWTH", pct(f.revenueGrowth)],
    ["PROFIT MARGIN", pct(f.profitMargins)],
    ["DEBT/EQUITY", deStr],
    ["DIVIDEND %", pct(f.dividendYield)],
    ["SHORT FLOAT", pct(f.shortPercentOfFloat)],
  ];

  const visible = rows.filter(([, v]) => v !== "N/A");

  return (
    <div>
      <div className="section-header">🏦 FUNDAMENTALS</div>
      {visible.length > 0 ? (
        <table className="rocky-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(([k, v]) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div
          style={{
            fontSize: 11,
            color: "#444",
            padding: "40px 0",
            textAlign: "center",
            lineHeight: 2,
          }}
        >
          Fundamental data not available
          <br />
          for this ticker via Yahoo Finance.
        </div>
      )}
    </div>
  );
}
