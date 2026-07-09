"use client";

import dynamic from "next/dynamic";
import { ChartData } from "@/lib/types";

// Plotly must run client-side only.
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

function hasData(arr: (number | null)[]): boolean {
  return arr.some((v) => v !== null && v !== undefined && !Number.isNaN(v));
}

export default function PriceChart({ chart }: { chart: ChartData }) {
  const x = chart.dates;

  // Volume bar colors: close >= open -> teal, else red (np.where port)
  const volColors = chart.close.map((c, i) =>
    c !== null && chart.open[i] !== null && c >= (chart.open[i] as number)
      ? "#00f5d4"
      : "#ff6b6b"
  );

  const data: Partial<Plotly.Data>[] = [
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
      xaxis: "x",
      yaxis: "y",
    } as Partial<Plotly.Data>,
  ];

  const emas: [keyof ChartData, string, string][] = [
    ["ema20", "#f5a623", "EMA 20"],
    ["ema50", "#c77dff", "EMA 50"],
    ["ema200", "#ff6b6b", "EMA 200"],
  ];
  for (const [key, color, name] of emas) {
    const series = chart[key] as (number | null)[];
    if (hasData(series)) {
      data.push({
        type: "scatter",
        mode: "lines",
        x,
        y: series,
        name,
        line: { color, width: 1.2 },
        xaxis: "x",
        yaxis: "y",
      } as Partial<Plotly.Data>);
    }
  }

  // Bollinger Bands — dotted, lower filled to upper
  data.push({
    type: "scatter",
    mode: "lines",
    x,
    y: chart.bbUpper,
    line: { color: "rgba(255,255,255,0.09)", width: 1, dash: "dot" },
    showlegend: false,
    xaxis: "x",
    yaxis: "y",
  } as Partial<Plotly.Data>);
  data.push({
    type: "scatter",
    mode: "lines",
    x,
    y: chart.bbLower,
    line: { color: "rgba(255,255,255,0.09)", width: 1, dash: "dot" },
    fill: "tonexty",
    fillcolor: "rgba(255,255,255,0.02)",
    showlegend: false,
    xaxis: "x",
    yaxis: "y",
  } as Partial<Plotly.Data>);

  // Volume (row 2)
  data.push({
    type: "bar",
    x,
    y: chart.volume,
    marker: { color: volColors },
    opacity: 0.7,
    showlegend: false,
    xaxis: "x2",
    yaxis: "y2",
  } as Partial<Plotly.Data>);

  // RSI (row 3)
  data.push({
    type: "scatter",
    mode: "lines",
    x,
    y: chart.rsi,
    line: { color: "#c77dff", width: 1.5 },
    showlegend: false,
    xaxis: "x3",
    yaxis: "y3",
  } as Partial<Plotly.Data>);

  const axisBase = { gridcolor: "#111122", zeroline: false };

  const layout: Partial<Plotly.Layout> = {
    plot_bgcolor: "#0d0d1a",
    paper_bgcolor: "#080810",
    font: { family: "IBM Plex Mono", color: "#888", size: 11 },
    height: 560,
    margin: { l: 0, r: 0, t: 30, b: 0 },
    showlegend: true,
    legend: {
      orientation: "h",
      yanchor: "bottom",
      y: 1.01,
      bgcolor: "rgba(0,0,0,0)",
      font: { size: 10 },
    },
    // Row heights 0.55 / 0.25 / 0.20 with 0.03 vertical spacing
    xaxis: { ...axisBase, anchor: "y", matches: "x3", showticklabels: false },
    yaxis: { ...axisBase, domain: [0.483, 1.0], side: "right", anchor: "x" },
    xaxis2: { ...axisBase, anchor: "y2", matches: "x3", showticklabels: false },
    yaxis2: { ...axisBase, domain: [0.218, 0.453], side: "right", anchor: "x2" },
    xaxis3: { ...axisBase, anchor: "y3", domain: [0, 1] },
    yaxis3: { ...axisBase, domain: [0.0, 0.188], side: "right", anchor: "x3" },
    shapes: [
      {
        type: "line",
        xref: "x3 domain",
        x0: 0,
        x1: 1,
        yref: "y3",
        y0: 70,
        y1: 70,
        line: { color: "rgba(255,107,107,0.31)", dash: "dot", width: 1 },
      },
      {
        type: "line",
        xref: "x3 domain",
        x0: 0,
        x1: 1,
        yref: "y3",
        y0: 30,
        y1: 30,
        line: { color: "rgba(0,245,212,0.31)", dash: "dot", width: 1 },
      },
    ],
  };

  return (
    <Plot
      data={data as Plotly.Data[]}
      layout={layout}
      config={{ scrollZoom: false, staticPlot: true, displayModeBar: false }}
      style={{ width: "100%", height: "560px" }}
      useResizeHandler
    />
  );
}
