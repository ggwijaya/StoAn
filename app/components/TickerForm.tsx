"use client";

import { useState } from "react";

const PERIODS = ["1mo", "3mo", "6mo", "1y", "2y"];

export default function TickerForm({
  onAnalyze,
  loading,
}: {
  onAnalyze: (ticker: string, period: string) => void;
  loading: boolean;
}) {
  const [ticker, setTicker] = useState("");
  const [period, setPeriod] = useState("1mo");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ticker.trim() || loading) return;
    onAnalyze(ticker.trim(), period);
  }

  return (
    <form className="rocky-form" onSubmit={submit}>
      <input
        className="rocky-input"
        placeholder="TICKER — e.g. BBCA.JK, ^JKSE, AAPL, BTC-USD"
        value={ticker}
        onChange={(e) => setTicker(e.target.value)}
        aria-label="Ticker"
      />
      <select
        className="rocky-select"
        value={period}
        onChange={(e) => setPeriod(e.target.value)}
        aria-label="Period"
      >
        {PERIODS.map((pr) => (
          <option key={pr} value={pr}>
            PERIOD · {pr}
          </option>
        ))}
      </select>
      <button className="rocky-btn" type="submit" disabled={loading}>
        {loading ? "…" : "ANALYZE"}
      </button>
    </form>
  );
}
