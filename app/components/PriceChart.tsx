"use client";

import { useEffect, useRef } from "react";
import type { Data, Layout, Config } from "plotly.js";
import { ChartData } from "@/lib/types";

function hasData(arr: (number | null)[]): boolean {
  return arr.some((v) => v !== null && v !== undefined && !Number.isNaN(v));
}

const AXIS = { gridcolor: "#111122", zeroline: false };
const THEME = {
  plot_bgcolor: "#0d0d1a",
  paper_bgcolor: "#080810",
  font: { family: "IBM Plex Mono", color: "#888", size: 11 },
};
const CONFIG: Partial<Config> = {
  staticPlot: true,
  displayModeBar: false,
  responsive: false,
};
// Shared horizontal gutters so all three panels' plot areas align vertically.
const MARGIN_LR = { l: 8, r: 58 };

type Fig = { data: Data[]; layout: Partial<Layout>; config: Partial<Config> };

function priceFig(chart: ChartData): Fig {
  const x = chart.dates;
  const data: Data[] = [
    {
      type: "candlestick",
      x,
      open: chart.open,
      high: chart.high,
      low: chart.low,
      close: chart.close,
      increasing: { line: { color: "#00f5d4" } },
      decreasing: { line: { color: "#ff6b6b" } },
      name: "Price",
    } as Data,
  ];
  const emas: [keyof ChartData, string, string][] = [
    ["ema20", "#f5a623", "EMA 20"],
    ["ema50", "#c77dff", "EMA 50"],
    ["ema200", "#ff6b6b", "EMA 200"],
  ];
  for (const [key, color, name] of emas) {
    const s = chart[key] as (number | null)[];
    if (hasData(s)) {
      data.push({ type: "scatter", mode: "lines", x, y: s, name, line: { color, width: 1.2 } } as Data);
    }
  }
  data.push({
    type: "scatter", mode: "lines", x, y: chart.bbUpper,
    line: { color: "rgba(255,255,255,0.09)", width: 1, dash: "dot" }, showlegend: false,
  } as Data);
  data.push({
    type: "scatter", mode: "lines", x, y: chart.bbLower,
    line: { color: "rgba(255,255,255,0.09)", width: 1, dash: "dot" },
    fill: "tonexty", fillcolor: "rgba(255,255,255,0.02)", showlegend: false,
  } as Data);

  return {
    data,
    layout: {
      ...THEME,
      height: 320,
      margin: { ...MARGIN_LR, t: 28, b: 0 },
      showlegend: true,
      legend: { orientation: "h", yanchor: "bottom", y: 1.0, x: 0, bgcolor: "rgba(0,0,0,0)", font: { size: 10 } },
      xaxis: { ...AXIS, showticklabels: false, rangeslider: { visible: false } },
      yaxis: { ...AXIS, side: "right" },
    },
    config: CONFIG,
  };
}

function volumeFig(chart: ChartData): Fig {
  const x = chart.dates;
  const colors = chart.close.map((c, i) =>
    c !== null && chart.open[i] !== null && c >= (chart.open[i] as number) ? "#00f5d4" : "#ff6b6b"
  );
  return {
    data: [{ type: "bar", x, y: chart.volume, marker: { color: colors }, opacity: 0.7, showlegend: false } as Data],
    layout: {
      ...THEME,
      height: 120,
      margin: { ...MARGIN_LR, t: 6, b: 0 },
      xaxis: { ...AXIS, showticklabels: false },
      yaxis: { ...AXIS, side: "right", nticks: 4 },
    },
    config: CONFIG,
  };
}

function rsiFig(chart: ChartData): Fig {
  const x = chart.dates;
  const line = (y0: number, color: string) => ({
    type: "line" as const, xref: "x domain" as const, x0: 0, x1: 1,
    yref: "y" as const, y0, y1: y0, line: { color, dash: "dot" as const, width: 1 },
  });
  return {
    data: [{ type: "scatter", mode: "lines", x, y: chart.rsi, line: { color: "#c77dff", width: 1.5 }, showlegend: false } as Data],
    layout: {
      ...THEME,
      height: 120,
      margin: { ...MARGIN_LR, t: 6, b: 22 },
      xaxis: { ...AXIS },
      yaxis: { ...AXIS, side: "right", range: [0, 100], nticks: 4 },
      shapes: [line(70, "rgba(255,107,107,0.31)"), line(30, "rgba(0,245,212,0.31)")],
    },
    config: CONFIG,
  };
}

export default function PriceChart({ chart }: { chart: ChartData }) {
  const priceRef = useRef<HTMLDivElement>(null);
  const volRef = useRef<HTMLDivElement>(null);
  const rsiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const price = priceRef.current;
    const vol = volRef.current;
    const rsi = rsiRef.current;
    if (!price || !vol || !rsi) return;
    let disposed = false;

    import("plotly.js-dist-min").then((mod) => {
      if (disposed) return;
      const Plotly = mod.default ?? mod;
      // Three independent single-panel plots avoid Plotly's candlestick
      // cross-subplot bleed that occurs with stacked domains in one figure.
      const pf = priceFig(chart);
      const vf = volumeFig(chart);
      const rf = rsiFig(chart);
      Plotly.newPlot(price, pf.data, pf.layout, pf.config);
      Plotly.newPlot(vol, vf.data, vf.layout, vf.config);
      Plotly.newPlot(rsi, rf.data, rf.layout, rf.config);
    });

    return () => {
      disposed = true;
      import("plotly.js-dist-min").then((mod) => {
        const Plotly = mod.default ?? mod;
        [price, vol, rsi].forEach((d) => d && Plotly.purge(d));
      });
    };
  }, [chart]);

  return (
    <div>
      <div ref={priceRef} style={{ width: "100%" }} />
      <div ref={volRef} style={{ width: "100%" }} />
      <div ref={rsiRef} style={{ width: "100%" }} />
    </div>
  );
}
