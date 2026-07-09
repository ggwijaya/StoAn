"use client";

import { useState } from "react";
import { AnalyzeResponse } from "@/lib/types";
import TickerForm from "./components/TickerForm";
import PriceHeader from "./components/PriceHeader";
import MetricsGrid from "./components/MetricsGrid";
import PriceChart from "./components/PriceChart";
import SignalsTable from "./components/SignalsTable";
import FundamentalsTable from "./components/FundamentalsTable";
import VerdictCard from "./components/VerdictCard";

export default function Home() {
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function analyze(ticker: string, period: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/analyze?ticker=${encodeURIComponent(ticker)}&period=${encodeURIComponent(
          period
        )}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not fetch data.");
        setData(null);
      } else {
        setData(json as AnalyzeResponse);
      }
    } catch (e) {
      setError(`Request failed. ${e instanceof Error ? e.message : ""}`);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="block-container">
      {/* Hero */}
      <div className="rocky-hero" style={{ marginBottom: 12 }}>
        <span
          className="hero-title"
          style={{
            fontFamily: "Bebas Neue, sans-serif",
            fontSize: 64,
            letterSpacing: "0.10em",
            color: "#00f5d4",
            textShadow: "0 0 40px rgba(0,245,212,0.45)",
          }}
        >
          ROCKY
        </span>
        <span
          className="hero-title"
          style={{
            fontFamily: "Bebas Neue, sans-serif",
            fontSize: 64,
            letterSpacing: "0.10em",
            color: "#fff",
            marginLeft: 14,
          }}
        >
          SIGNAL
        </span>
        <br />
        <span
          style={{
            fontFamily: "IBM Plex Mono, monospace",
            fontSize: 11,
            color: "#444",
            letterSpacing: "0.25em",
          }}
        >
          STOCK INTELLIGENCE TERMINAL
        </span>
      </div>
      <div
        className="rocky-divider"
        style={{
          height: 2,
          background: "linear-gradient(90deg,#00f5d4,transparent)",
          width: 320,
          marginBottom: 32,
        }}
      />

      <TickerForm onAnalyze={analyze} loading={loading} />
      <hr className="hr" />

      {error && <div className="error-box">{error}</div>}

      {loading && !data && (
        <div style={{ textAlign: "center", padding: "40px 0", color: "#444" }}>
          Fetching…
        </div>
      )}

      {data && (
        <>
          <PriceHeader data={data} />
          <MetricsGrid data={data} />

          <div className="section-header">📈 PRICE CHART + INDICATORS</div>
          <PriceChart chart={data.chart} />

          <div className="two-col" style={{ marginTop: 8 }}>
            <SignalsTable data={data} />
            <FundamentalsTable data={data} />
          </div>

          <VerdictCard data={data} />

          {data.longBusinessSummary && (
            <details className="expander">
              <summary>🏢 COMPANY OVERVIEW</summary>
              <div
                className="expander-body"
                style={{ fontSize: 12, color: "#aaa", lineHeight: 1.8 }}
              >
                {data.longBusinessSummary}
              </div>
            </details>
          )}

          <br />
          <div
            style={{
              fontSize: 10,
              color: "#222",
              textAlign: "center",
              marginTop: 20,
            }}
          >
            ROCKY SIGNAL TERMINAL — DATA VIA YAHOO FINANCE — NOT FINANCIAL ADVICE
          </div>
        </>
      )}

      {!data && !loading && !error && (
        <div style={{ textAlign: "center", padding: "60px 0" }}>
          <div style={{ fontSize: 52, marginBottom: 16 }}>📡</div>
          <div
            style={{
              fontFamily: "Bebas Neue, sans-serif",
              fontSize: 20,
              letterSpacing: "0.2em",
              color: "#1e1e30",
            }}
          >
            AWAITING TICKER INPUT
          </div>
          <div style={{ fontSize: 11, color: "#151520", marginTop: 10 }}>
            AAPL · TSLA · NVDA · BTC-USD · ^JKSE · BBCA.JK · TLKM.JK
          </div>
        </div>
      )}
    </main>
  );
}
