"use client";

import { AnalyzeResponse } from "@/lib/types";
import { p } from "@/lib/format";

export default function PriceHeader({ data }: { data: AnalyzeResponse }) {
  const { ticker, price, change, pctChg, longName, ccy, isIdr } = data;
  const up = change >= 0;
  const chgColor = up ? "#00f5d4" : "#ff6b6b";
  const arrow = up ? "▲" : "▼";
  const badge = isIdr;

  return (
    <div
      style={{
        display: "flex",
        alignItems: badge ? "center" : "flex-end",
        gap: 14,
        marginBottom: 20,
        flexWrap: "wrap",
      }}
    >
      <span
        style={{
          fontFamily: "Bebas Neue, sans-serif",
          fontSize: 24,
          color: "#00f5d4",
          letterSpacing: "0.08em",
        }}
      >
        {ticker}
      </span>
      {badge && (
        <span
          style={{
            background: "rgba(255,214,10,0.1)",
            border: "1px solid #ffd60a30",
            borderRadius: 4,
            padding: "2px 8px",
            fontSize: 10,
            color: "#ffd60a",
          }}
        >
          IDX · INDONESIA
        </span>
      )}
      <span
        style={{
          fontFamily: "Bebas Neue, sans-serif",
          fontSize: 18,
          color: "#fff",
        }}
      >
        {p(price, ccy, isIdr)}
      </span>
      <span style={{ fontSize: 12, color: chgColor }}>
        {arrow} {p(Math.abs(change), ccy, isIdr)} ({Math.abs(pctChg).toFixed(2)}%)
      </span>
      <span style={{ fontSize: 11, color: "#333", marginLeft: "auto" }}>
        {longName}
      </span>
    </div>
  );
}
