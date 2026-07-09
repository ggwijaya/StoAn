"""Vercel Python serverless function — Rocky Signal analysis endpoint.

Ports the analytical logic from the original Streamlit `app.py` verbatim
(indicators, multi-tier yfinance fetch, signal evaluation, verdict inputs).
The Streamlit UI is rebuilt in Next.js; this function returns one JSON payload.

Route:  GET /api/analyze?ticker=AAPL&period=1mo
"""

import json
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pandas as pd
import yfinance as yf

VALID_PERIODS = {"1mo", "3mo", "6mo", "1y", "2y"}

_FAST_INFO_MAP = (
    ("marketCap",          "market_cap"),
    ("fiftyTwoWeekHigh",   "year_high"),
    ("fiftyTwoWeekLow",    "year_low"),
    ("averageVolume",      "three_month_average_volume"),
    ("currency",           "currency"),
    ("lastPrice",          "last_price"),
)


# ── INDICATORS (pure numpy/pandas — ported verbatim from app.py) ──
def calc_ema(s, span):
    return s.ewm(span=span, adjust=False).mean()


def calc_rsi(s, period=14):
    d = s.diff(); gain = d.clip(lower=0); loss = -d.clip(upper=0)
    ag = gain.ewm(com=period-1, min_periods=period).mean()
    al = loss.ewm(com=period-1, min_periods=period).mean()
    return 100 - (100 / (1 + ag/al))


def calc_macd(s, fast=12, slow=26, sig=9):
    ml = calc_ema(s, fast) - calc_ema(s, slow); sl = calc_ema(ml, sig); return ml, sl, ml-sl


def calc_bb(s, period=20, std=2):
    m = s.rolling(period).mean(); sd = s.rolling(period).std(); return m+std*sd, m, m-std*sd


def calc_atr(h, l, c, period=14):
    tr = pd.concat([h-l, (h-c.shift()).abs(), (l-c.shift()).abs()], axis=1).max(axis=1)
    return tr.ewm(com=period-1, min_periods=period).mean()


def calc_sr(df, lookback=60):
    if len(df) < 5:
        return None, None
    recent = df.tail(lookback)
    highs = recent["High"].values; lows = recent["Low"].values
    price = float(df["Close"].iloc[-1])
    p_highs, p_lows = [], []
    for i in range(2, len(recent) - 2):
        if highs[i] > highs[i-1] and highs[i] > highs[i-2] and highs[i] > highs[i+1] and highs[i] > highs[i+2]:
            p_highs.append(float(highs[i]))
        if lows[i] < lows[i-1] and lows[i] < lows[i-2] and lows[i] < lows[i+1] and lows[i] < lows[i+2]:
            p_lows.append(float(lows[i]))
    res_above = [h for h in p_highs if h > price]
    sup_below = [l for l in p_lows if l < price]
    period_high = float(recent["High"].max()); period_low = float(recent["Low"].min())
    resistance = min(res_above) if res_above else (period_high if period_high > price else None)
    support = max(sup_below) if sup_below else (period_low if period_low < price else None)
    return support, resistance


def compute_indicators(df):
    df = df.copy()
    df["EMA_20"] = calc_ema(df["Close"], 20)
    df["EMA_50"] = calc_ema(df["Close"], 50)
    df["EMA_200"] = calc_ema(df["Close"], 200)
    df["RSI"] = calc_rsi(df["Close"])
    df["MACD"], df["MACD_Signal"], df["MACD_Hist"] = calc_macd(df["Close"])
    df["BB_Upper"], df["BB_Mid"], df["BB_Lower"] = calc_bb(df["Close"])
    df["ATR"] = calc_atr(df["High"], df["Low"], df["Close"])
    return df


# ── DATA FETCH (multi-tier — ported verbatim, minus @st.cache_data) ──
def fetch_data(ticker, period):
    t = yf.Ticker(ticker)
    _is_index  = ticker.startswith('^')
    _is_crypto = (not _is_index and '-' in ticker and
                  ticker.split('-')[-1].upper() in {'USD','BTC','ETH','EUR','GBP','JPY','USDT','USDC','AUD','CAD','CHF'})
    _is_equity = not _is_index and not _is_crypto

    def _fetch_hist():
        try:
            h = t.history(period=period, interval="1d")
            if not h.empty and isinstance(h.columns, pd.MultiIndex):
                h.columns = h.columns.droplevel(1)
            return h
        except Exception:
            return pd.DataFrame()

    def _fetch_info():
        try:
            raw = t.info
            return raw if isinstance(raw, dict) else {}
        except Exception:
            try:
                _q = getattr(t, "_quote", None)
                partial = getattr(_q, "_info", None) if _q else None
                return partial if isinstance(partial, dict) else {}
            except Exception:
                return {}

    def _fetch_divs():
        try:
            return t.dividends
        except Exception:
            return pd.Series(dtype=float)

    with ThreadPoolExecutor(max_workers=3 if _is_equity else 2) as pool:
        fut_hist = pool.submit(_fetch_hist)
        fut_info = pool.submit(_fetch_info)
        fut_divs = pool.submit(_fetch_divs) if _is_equity else None
        hist = fut_hist.result()
        info = fut_info.result()
        divs = fut_divs.result() if fut_divs is not None else None

    if hist.empty:
        try:
            hist = yf.download(ticker, period=period, interval="1d", progress=False, auto_adjust=True)
            if not hist.empty and isinstance(hist.columns, pd.MultiIndex):
                hist.columns = hist.columns.droplevel(1)
        except Exception:
            pass

    # 2. Authenticated quoteSummary retry — equities only
    _key_funds = ("trailingPE", "forwardPE", "priceToBook", "profitMargins", "trailingEps")
    if _is_equity and not all(info.get(k) for k in _key_funds):
        _qs = None
        try:
            _q = getattr(t, "_quote", None)
            if _q is not None and hasattr(_q, "_fetch"):
                _qs = _q._fetch(modules=["financialData", "defaultKeyStatistics", "summaryDetail"])
        except Exception:
            _qs = None
        if not _qs:
            try:
                _yfdata = getattr(t, "_data", None)
                _get = getattr(_yfdata, "get_raw_json", None) if _yfdata else None
                if _get:
                    _qs = _get(
                        f"https://query2.finance.yahoo.com/v10/finance/quoteSummary/{ticker}",
                        params={
                            "modules": "defaultKeyStatistics,summaryDetail,financialData",
                            "corsDomain": "finance.yahoo.com",
                            "formatted": "false",
                            "symbol": ticker,
                        },
                    )
            except Exception:
                _qs = None
        if isinstance(_qs, dict):
            try:
                for _qk in ("quoteSummary", "quoteResponse"):
                    _box = _qs.get(_qk) or {}
                    _entries = _box.get("result") or []
                    for _entry in _entries:
                        if not isinstance(_entry, dict):
                            continue
                        for _mod in _entry.values():
                            if not isinstance(_mod, dict):
                                continue
                            for k, v in _mod.items():
                                val = v.get("raw") if isinstance(v, dict) and "raw" in v else (None if isinstance(v, dict) else v)
                                if val is not None and not info.get(k):
                                    info[k] = val
            except Exception:
                pass

    # 3. fast_info — chart API, always reliable for price/market metrics
    try:
        fi = t.fast_info
        for key, attr in _FAST_INFO_MAP:
            if not info.get(key):
                val = getattr(fi, attr, None)
                if val is not None:
                    info[key] = val
    except Exception:
        pass

    # 4. Dividend yield
    if _is_equity and not info.get("dividendYield") and not hist.empty and divs is not None:
        try:
            if not divs.empty:
                cutoff = pd.Timestamp.now(tz=divs.index.tz) - pd.DateOffset(years=1)
                annual_div = float(divs[divs.index >= cutoff].sum())
                last_px = float(hist["Close"].iloc[-1])
                if annual_div > 0 and last_px > 0:
                    info["dividendYield"] = annual_div / last_px
        except Exception:
            pass

    return hist, info


# ── SIGNAL EVALUATION (ported verbatim) ──
def evaluate_signals(df, info):
    signals, score = [], 0
    last = df.iloc[-1]; price = last["Close"]
    e20, e50, e200 = last["EMA_20"], last["EMA_50"], last["EMA_200"]
    if price > e20 > e50 > e200: signals.append(("bull","STRONG UPTREND (P>EMA20>50>200)")); score += 3
    elif price > e50 > e200: signals.append(("bull","UPTREND (P>EMA50>200)")); score += 2
    elif price < e20 < e50 < e200: signals.append(("bear","STRONG DOWNTREND")); score -= 3
    elif price < e50: signals.append(("bear","BELOW KEY MAs")); score -= 1
    else: signals.append(("neut","MIXED TREND"))
    rsi = last["RSI"]
    if not pd.isna(rsi):
        if rsi > 70: signals.append(("bear",f"RSI OVERBOUGHT ({rsi:.1f})")); score -= 1
        elif rsi < 30: signals.append(("bull",f"RSI OVERSOLD ({rsi:.1f})")); score += 1
        elif 45 <= rsi <= 60 and price > e50: signals.append(("bull",f"RSI HEALTHY ({rsi:.1f})")); score += 1
        elif 40 <= rsi <= 55 and price < e50: signals.append(("bear",f"RSI WEAK ({rsi:.1f})")); score -= 1
        else: signals.append(("neut",f"RSI NEUTRAL ({rsi:.1f})"))
    macd, sig = last["MACD"], last["MACD_Signal"]
    if not pd.isna(macd) and not pd.isna(sig):
        if macd > sig and macd > 0: signals.append(("bull","MACD BULLISH ABOVE ZERO")); score += 2
        elif macd > sig: signals.append(("bull","MACD BULLISH CROSSOVER")); score += 1
        elif macd < sig and macd < 0: signals.append(("bear","MACD BEARISH BELOW ZERO")); score -= 2
        else: signals.append(("bear","MACD BEARISH CROSSOVER")); score -= 1
    hist_col = df["MACD_Hist"]
    if len(hist_col) >= 3:
        h1, h2, h3 = hist_col.iloc[-1], hist_col.iloc[-2], hist_col.iloc[-3]
        if not (pd.isna(h1) or pd.isna(h2) or pd.isna(h3)):
            if h1 > h2 > h3: signals.append(("bull","MACD MOMENTUM RISING")); score += 1
            elif h1 < h2 < h3: signals.append(("bear","MACD MOMENTUM FALLING")); score -= 1
    avg_vol = df["Volume"].rolling(20).mean().iloc[-1]; cur_vol = last["Volume"]
    if avg_vol > 0 and cur_vol > avg_vol * 1.5:
        vol_bull = last["Close"] >= last["Open"]
        signals.append(("bull" if vol_bull else "bear", f"HIGH VOLUME ({cur_vol/avg_vol:.1f}x AVG)"))
        score += 1 if vol_bull else -1
    if not pd.isna(last["BB_Upper"]):
        if price >= last["BB_Upper"]: signals.append(("bear","AT UPPER BB")); score -= 1
        elif price <= last["BB_Lower"]: signals.append(("bull","AT LOWER BB")); score += 1
    return signals, score


# ── JSON serialization helpers ──
def _num(v):
    """Convert numpy/pandas scalars to JSON-safe floats; NaN/inf → None."""
    if v is None:
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    if np.isnan(f) or np.isinf(f):
        return None
    return f


def _series(s):
    """A pandas Series → list of JSON-safe floats (NaN → None)."""
    return [_num(x) for x in s]


def build_payload(ticker, period):
    hist, info = fetch_data(ticker, period)
    if hist.empty or len(hist) < 10:
        return None, "No data. Check ticker symbol."

    hist = compute_indicators(hist)
    last = hist.iloc[-1]

    price = (info.get("currentPrice") or info.get("regularMarketPrice")
             or info.get("lastPrice") or float(last["Close"]))
    prev_close = (info.get("previousClose") or info.get("regularMarketPreviousClose")
                  or float(hist.iloc[-2]["Close"]))
    price = float(price); prev_close = float(prev_close)
    change = price - prev_close
    pct_chg = (change / prev_close) * 100 if prev_close else 0.0

    _52w_high = info.get("fiftyTwoWeekHigh") or float(hist["High"].max())
    _52w_low = info.get("fiftyTwoWeekLow") or float(hist["Low"].min())
    _avg_vol = info.get("averageVolume") or float(hist["Volume"].mean())

    currency = info.get("currency", "USD")
    is_idr = currency == "IDR" or ticker.endswith(".JK") or ticker in ["^JKSE", "^JKLQ45"]
    ccy = "Rp " if is_idr else ("$" if currency in ["USD", ""] else currency + " ")

    signals, score = evaluate_signals(hist, info)
    support, resistance = calc_sr(hist)

    atr = last["ATR"]
    atr = float(atr) if not pd.isna(atr) and atr != 0 else price * 0.02

    dates = [d.strftime("%Y-%m-%d") for d in hist.index]

    fundamentals = {
        "peRatio": _num(info.get("trailingPE")),
        "trailingEps": _num(info.get("trailingEps")),
        "fwdPe": _num(info.get("forwardPE")),
        "pegRatio": _num(info.get("pegRatio")),
        "priceToSales": _num(info.get("priceToSalesTrailing12Months")),
        "priceToBook": _num(info.get("priceToBook")),
        "forwardEps": _num(info.get("forwardEps")),
        "revenueGrowth": _num(info.get("revenueGrowth")),
        "profitMargins": _num(info.get("profitMargins")),
        "debtToEquity": _num(info.get("debtToEquity")),
        "dividendYield": _num(info.get("dividendYield")),
        "shortPercentOfFloat": _num(info.get("shortPercentOfFloat")),
    }

    payload = {
        "ticker": ticker,
        "longName": info.get("longName", "") or "",
        "longBusinessSummary": info.get("longBusinessSummary", "") or "",
        "currency": currency,
        "isIdr": bool(is_idr),
        "ccy": ccy,
        "price": price,
        "prevClose": prev_close,
        "change": change,
        "pctChg": pct_chg,
        "marketCap": _num(info.get("marketCap")),
        "yearHigh": _num(_52w_high),
        "yearLow": _num(_52w_low),
        "avgVol": _num(_avg_vol),
        "chart": {
            "dates": dates,
            "open": _series(hist["Open"]),
            "high": _series(hist["High"]),
            "low": _series(hist["Low"]),
            "close": _series(hist["Close"]),
            "volume": _series(hist["Volume"]),
            "ema20": _series(hist["EMA_20"]),
            "ema50": _series(hist["EMA_50"]),
            "ema200": _series(hist["EMA_200"]),
            "bbUpper": _series(hist["BB_Upper"]),
            "bbLower": _series(hist["BB_Lower"]),
            "rsi": _series(hist["RSI"]),
        },
        "indicators": {
            "ema20": _num(last["EMA_20"]),
            "ema50": _num(last["EMA_50"]),
            "ema200": _num(last["EMA_200"]),
            "rsi": _num(last["RSI"]),
            "atr": _num(last["ATR"]),
            "macd": _num(last["MACD"]),
            "macdSignal": _num(last["MACD_Signal"]),
        },
        "signals": [{"dir": d, "label": lbl} for d, lbl in signals],
        "score": int(score),
        "fundamentals": fundamentals,
        "verdict": {
            "atr": atr,
            "support": _num(support),
            "resistance": _num(resistance),
        },
    }
    return payload, None


class handler(BaseHTTPRequestHandler):
    def _send(self, status, body, cache=False):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        if cache:
            self.send_header("Cache-Control", "s-maxage=300, stale-while-revalidate=60")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode("utf-8"))

    def do_GET(self):
        try:
            qs = parse_qs(urlparse(self.path).query)
            raw_ticker = (qs.get("ticker", [""])[0] or "").strip().upper()
            period = (qs.get("period", ["1mo"])[0] or "1mo").strip()

            if not raw_ticker:
                return self._send(400, {"error": "Missing ticker."})
            if any(c in raw_ticker for c in (" ", ",", ";", "\t")):
                return self._send(400, {"error": "Enter one ticker at a time — e.g. AAPL, BTC-USD, BBCA.JK"})
            if period not in VALID_PERIODS:
                period = "1mo"

            try:
                payload, err = build_payload(raw_ticker, period)
            except Exception as e:
                return self._send(502, {"error": f"Could not fetch {raw_ticker}. Check the ticker. ({e})"})

            if err:
                return self._send(404, {"error": err})
            return self._send(200, payload, cache=True)
        except Exception as e:
            return self._send(500, {"error": str(e)})
