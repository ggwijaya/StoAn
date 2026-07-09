// Port of generate_verdict() from app.py. Runs client-side so the Entry/Avg
// Price input recomputes stop/target instantly with no network round-trip.
//
// support/resistance are computed once server-side (calc_sr uses the last
// historical close, independent of the entry price) and passed through here.

export interface VerdictInput {
  score: number;
  atr: number;
  entryPrice: number;
  support: number | null;
  resistance: number | null;
}

export interface Verdict {
  action: string;
  color: string;
  bias: string;
  score: number;
  stop: number;
  target: number;
  atr: number;
  rr: number;
  support: number | null;
  resistance: number | null;
}

export function generateVerdict({
  score,
  atr,
  entryPrice,
  support,
  resistance,
}: VerdictInput): Verdict {
  const price = entryPrice;
  // atr fallback mirrors the Python guard (NaN/0 -> price * 0.02)
  let a = atr;
  if (a === null || a === undefined || Number.isNaN(a) || a === 0) {
    a = price * 0.02;
  }
  const floor = price * 0.01;

  let action: string;
  let color: string;
  let bias: string;
  let stop: number;
  let target: number;

  if (score >= 4) {
    action = "BUY / LONG";
    color = "#00f5d4";
    bias = "Bullish";
    stop = Math.max(floor, price - a * 2);
    target = price + a * 4;
  } else if (score <= -4) {
    action = "AVOID / SHORT BIAS";
    color = "#ff6b6b";
    bias = "Bearish";
    stop = price + a * 2;
    target = Math.max(floor, price - a * 4);
  } else if (score < 0) {
    action = "WAIT / NEUTRAL";
    color = "#f5a623";
    bias = "Neutral";
    stop = price + a * 1.5;
    target = Math.max(floor, price - a * 3);
  } else {
    action = "WAIT / NEUTRAL";
    color = "#f5a623";
    bias = "Neutral";
    stop = Math.max(floor, price - a * 1.5);
    target = price + a * 3;
  }

  const denom = Math.abs(price - stop);
  const rr = denom > 0 ? Math.round((Math.abs(target - price) / denom) * 100) / 100 : 0;

  return { action, color, bias, score, stop, target, atr: a, rr, support, resistance };
}
