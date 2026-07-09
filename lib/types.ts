// Shape of the /api/analyze JSON response.

export interface ChartData {
  dates: string[];
  open: (number | null)[];
  high: (number | null)[];
  low: (number | null)[];
  close: (number | null)[];
  volume: (number | null)[];
  ema20: (number | null)[];
  ema50: (number | null)[];
  ema200: (number | null)[];
  bbUpper: (number | null)[];
  bbLower: (number | null)[];
  rsi: (number | null)[];
}

export interface Indicators {
  ema20: number | null;
  ema50: number | null;
  ema200: number | null;
  rsi: number | null;
  atr: number | null;
  macd: number | null;
  macdSignal: number | null;
}

export type SignalDir = "bull" | "bear" | "neut";

export interface Signal {
  dir: SignalDir;
  label: string;
}

export interface Fundamentals {
  peRatio: number | null;
  trailingEps: number | null;
  fwdPe: number | null;
  pegRatio: number | null;
  priceToSales: number | null;
  priceToBook: number | null;
  forwardEps: number | null;
  revenueGrowth: number | null;
  profitMargins: number | null;
  debtToEquity: number | null;
  dividendYield: number | null;
  shortPercentOfFloat: number | null;
}

export interface AnalyzeResponse {
  ticker: string;
  longName: string;
  longBusinessSummary: string;
  currency: string;
  isIdr: boolean;
  ccy: string;
  price: number;
  prevClose: number;
  change: number;
  pctChg: number;
  marketCap: number | null;
  yearHigh: number | null;
  yearLow: number | null;
  avgVol: number | null;
  chart: ChartData;
  indicators: Indicators;
  signals: Signal[];
  score: number;
  fundamentals: Fundamentals;
  verdict: {
    atr: number;
    support: number | null;
    resistance: number | null;
  };
}
