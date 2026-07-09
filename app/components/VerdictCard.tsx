"use client";

import { useState } from "react";
import { AnalyzeResponse } from "@/lib/types";
import { p, fmt } from "@/lib/format";
import { generateVerdict } from "@/lib/verdict";

export default function VerdictCard({ data }: { data: AnalyzeResponse }) {
  const { ticker, price, score, ccy, isIdr, signals } = data;
  const [entry, setEntry] = useState<string>("");

  const entryNum = parseFloat(entry);
  const useCustom = !Number.isNaN(entryNum) && entryNum > 0;
  const entryPrice = useCustom ? entryNum : price;

  const v = generateVerdict({
    score,
    atr: data.verdict.atr,
    entryPrice,
    support: data.verdict.support,
    resistance: data.verdict.resistance,
  });

  const stopArrow = v.stop < entryPrice ? "↓" : "↑";
  const targetArrow = v.target > entryPrice ? "↑" : "↓";

  const atrStr = isIdr
    ? `${ccy}${v.atr.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
    : `${ccy}${v.atr.toFixed(2)}`;
  const supStr = v.support !== null ? p(v.support, ccy, isIdr) : "N/A";
  const resStr = v.resistance !== null ? p(v.resistance, ccy, isIdr) : "N/A";

  const metrics: [string, string][] = [
    ["ACTION", v.action],
    ["SIGNAL SCORE", `${score >= 0 ? "+" : ""}${score} / 9`],
    [`STOP LOSS ${stopArrow}`, p(v.stop, ccy, isIdr)],
    [`TARGET ${targetArrow}`, p(v.target, ccy, isIdr)],
  ];

  return (
    <div>
      <div className="section-header">⚡ TRADER&apos;S VERDICT — {ticker}</div>

      <div style={{ maxWidth: 240, marginBottom: 14 }}>
        <label className="m-label" htmlFor="entry-price">
          Entry / Avg Price
        </label>
        <input
          id="entry-price"
          className="rocky-input"
          type="number"
          min={0}
          step="0.01"
          placeholder="live price"
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
        />
        <div style={{ fontSize: 10, color: "#555", marginTop: 4 }}>
          Enter your buy price or average cost. Leave blank to use the live
          market price.
        </div>
      </div>

      <div className="metrics-grid">
        {metrics.map(([label, value]) => (
          <div className="metric-card" key={label}>
            <div className="metric-label">{label}</div>
            <div className="metric-value">{value}</div>
          </div>
        ))}
      </div>

      <div className="verdict-box">
        <span
          style={{
            fontFamily: "Bebas Neue, sans-serif",
            fontSize: 22,
            color: v.color,
          }}
        >
          {v.action}
        </span>
        <span style={{ fontSize: 12, color: "#666", marginLeft: 14 }}>
          Score: {score >= 0 ? "+" : ""}
          {score} | R:R = 1:{v.rr} | ATR = {atrStr}
        </span>
        <br />
        <br />
        <span style={{ fontSize: 12, color: "#aaa", lineHeight: 1.8 }}>
          📍 <b>Entry:</b> {p(entryPrice, ccy, isIdr)}
          {useCustom && (
            <span style={{ fontSize: 10, color: "#555" }}> (custom)</span>
          )}
          &nbsp; 🛑 <b>Stop {stopArrow}:</b> {p(v.stop, ccy, isIdr)} &nbsp; 🎯{" "}
          <b>Target {targetArrow}:</b> {p(v.target, ccy, isIdr)}
          <br />
          🔽 <b>Support:</b> {supStr} &nbsp; 🔼 <b>Resistance:</b> {resStr}
          <br />
          Bias is{" "}
          <b style={{ color: v.color }}>{v.bias}</b> based on {signals.length}{" "}
          active signals
        </span>
      </div>
    </div>
  );
}
