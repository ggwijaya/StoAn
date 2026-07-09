// Formatting helpers — ported from app.py (fmt / fmt_large / p / big / pct).
// The Streamlit `esc()` ($ -> &#36;) workaround is dropped: React has no LaTeX
// parsing of `$`, so plain strings are safe.

export function isNil(v: number | null | undefined): v is null | undefined {
  return v === null || v === undefined || Number.isNaN(v);
}

// fmt(val, decimals=2, prefix="", suffix="")
export function fmt(
  val: number | null | undefined,
  decimals = 2,
  prefix = "",
  suffix = ""
): string {
  if (isNil(val)) return "N/A";
  return `${prefix}${val.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${suffix}`;
}

// fmt_large(val, prefix="$") — share/large-number abbreviation
export function fmtLarge(val: number | null | undefined, prefix = "$"): string {
  if (isNil(val)) return "N/A";
  if (val >= 1e12) return `${prefix}${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `${prefix}${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `${prefix}${(val / 1e6).toFixed(2)}M`;
  return `${prefix}${val.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

// p(val) — price formatting, currency-aware (IDR = 0 decimals, else 2)
export function p(
  val: number | null | undefined,
  ccy: string,
  isIdr: boolean
): string {
  if (isNil(val)) return "N/A";
  const decimals = isIdr ? 0 : 2;
  return `${ccy}${val.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

// big(val) — market-cap style abbreviation, currency-aware
export function big(
  val: number | null | undefined,
  ccy: string,
  isIdr: boolean
): string {
  if (isNil(val)) return "N/A";
  if (isIdr) {
    if (val >= 1e12) return `${ccy}${(val / 1e12).toFixed(2)}T`;
    if (val >= 1e9) return `${ccy}${(val / 1e9).toFixed(2)}M`;
    return `${ccy}${val.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  }
  if (val >= 1e12) return `${ccy}${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `${ccy}${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `${ccy}${(val / 1e6).toFixed(2)}M`;
  return `${ccy}${val.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

// pct(v) — value is a fraction; rendered as percentage
export function pct(v: number | null | undefined): string {
  if (isNil(v)) return "N/A";
  return fmt(v * 100, 2, "", "%");
}
