"use client";

import { AnalyzeResponse } from "@/lib/types";
import { p, fmt } from "@/lib/format";

export default function SignalsTable({ data }: { data: AnalyzeResponse }) {
  const { signals, indicators, price, ccy, isIdr } = data;
  const i = indicators;

  const dir = (v: number | null, ref: number | null) =>
    v !== null && ref !== null && price > v ? "↑ Bull" : "↓ Bear";

  const rsiSig =
    i.rsi === null ? "—" : i.rsi > 70 ? "OB" : i.rsi < 30 ? "OS" : "Neutral";
  const macdSig =
    i.macd !== null && i.macdSignal !== null && i.macd > i.macdSignal
      ? "↑ Bull"
      : "↓ Bear";

  const rows: [string, string, string][] = [
    ["PRICE", p(price, ccy, isIdr), "—"],
    ["EMA 20", p(i.ema20, ccy, isIdr), dir(i.ema20, i.ema20)],
    ["EMA 50", p(i.ema50, ccy, isIdr), dir(i.ema50, i.ema50)],
    ["EMA 200", p(i.ema200, ccy, isIdr), dir(i.ema200, i.ema200)],
    ["RSI 14", fmt(i.rsi, 1), rsiSig],
    ["ATR 14", p(i.atr, ccy, isIdr), "Volatility"],
    ["MACD", fmt(i.macd, 2), macdSig],
  ];

  const cls = (d: string) =>
    d === "bull" ? "tag-bull" : d === "bear" ? "tag-bear" : "tag-neut";

  return (
    <div>
      <div className="section-header">⚡ TECHNICAL SIGNALS</div>
      <div style={{ marginBottom: 12 }}>
        {signals.map((s, idx) => (
          <span className={`tag ${cls(s.dir)}`} key={idx}>
            {s.label}
          </span>
        ))}
      </div>
      <table className="rocky-table">
        <thead>
          <tr>
            <th>Indicator</th>
            <th>Value</th>
            <th>Signal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([ind, val, sig]) => (
            <tr key={ind}>
              <td>{ind}</td>
              <td>{val}</td>
              <td>{sig}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
