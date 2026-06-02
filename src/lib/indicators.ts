import type { Candle } from "./types";

// ─────────────────────────────────────────────────────────────────────────
// Technical indicators. Each returns an array aligned with the input length;
// undefined entries mark the warm-up period before the indicator is valid.
// ─────────────────────────────────────────────────────────────────────────

export type Series = (number | undefined)[];

export function sma(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(undefined);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function ema(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(undefined);
  const k = 2 / (period + 1);
  let prev: number | undefined;
  let seed = 0;
  for (let i = 0; i < values.length; i++) {
    if (i < period) {
      seed += values[i];
      if (i === period - 1) {
        prev = seed / period;
        out[i] = prev;
      }
      continue;
    }
    prev = values[i] * k + (prev as number) * (1 - k);
    out[i] = prev;
  }
  return out;
}

export function rsi(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(undefined);
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);
    if (i <= period) {
      avgGain += gain;
      avgLoss += loss;
      if (i === period) {
        avgGain /= period;
        avgLoss /= period;
        out[i] = rsiVal(avgGain, avgLoss);
      }
    } else {
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
      out[i] = rsiVal(avgGain, avgLoss);
    }
  }
  return out;
}

function rsiVal(avgGain: number, avgLoss: number): number {
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export interface MacdResult {
  macd: Series;
  signal: Series;
  hist: Series;
}

export function macd(
  values: number[],
  fast: number,
  slow: number,
  signalPeriod: number
): MacdResult {
  const emaFast = ema(values, fast);
  const emaSlow = ema(values, slow);
  const macdLine: Series = values.map((_, i) =>
    emaFast[i] !== undefined && emaSlow[i] !== undefined
      ? (emaFast[i] as number) - (emaSlow[i] as number)
      : undefined
  );
  const defined = macdLine.map((v) => (v === undefined ? 0 : v));
  const firstValid = macdLine.findIndex((v) => v !== undefined);
  const sig = ema(defined, signalPeriod).map((v, i) =>
    i >= firstValid + signalPeriod ? v : undefined
  );
  const hist: Series = macdLine.map((v, i) =>
    v !== undefined && sig[i] !== undefined ? v - (sig[i] as number) : undefined
  );
  return { macd: macdLine, signal: sig, hist };
}

export interface BollingerResult {
  upper: Series;
  middle: Series;
  lower: Series;
}

export function bollinger(values: number[], period: number, mult: number): BollingerResult {
  const middle = sma(values, period);
  const upper: Series = new Array(values.length).fill(undefined);
  const lower: Series = new Array(values.length).fill(undefined);
  for (let i = period - 1; i < values.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += (values[j] - (middle[i] as number)) ** 2;
    const std = Math.sqrt(sum / period);
    upper[i] = (middle[i] as number) + mult * std;
    lower[i] = (middle[i] as number) - mult * std;
  }
  return { upper, middle, lower };
}

export function atr(candles: Candle[], period: number): Series {
  const tr: number[] = candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prevClose = candles[i - 1].close;
    return Math.max(
      c.high - c.low,
      Math.abs(c.high - prevClose),
      Math.abs(c.low - prevClose)
    );
  });
  return ema(tr, period);
}

// Donchian channel high/low over a lookback (excludes current bar).
export function donchian(candles: Candle[], period: number): { upper: Series; lower: Series } {
  const upper: Series = new Array(candles.length).fill(undefined);
  const lower: Series = new Array(candles.length).fill(undefined);
  for (let i = period; i < candles.length; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period; j < i; j++) {
      hi = Math.max(hi, candles[j].high);
      lo = Math.min(lo, candles[j].low);
    }
    upper[i] = hi;
    lower[i] = lo;
  }
  return { upper, lower };
}

// Raw ATR (Wilder smoothed via ema in atr()) exposed as plain number[] for sizing.
export function atrValues(candles: Candle[], period: number): Series {
  return atr(candles, period);
}

// Stochastic oscillator → %K (smoothed) and %D.
export function stochastic(
  candles: Candle[],
  period: number,
  smooth: number
): { k: Series; d: Series } {
  const rawK: Series = new Array(candles.length).fill(undefined);
  for (let i = period - 1; i < candles.length; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      hi = Math.max(hi, candles[j].high);
      lo = Math.min(lo, candles[j].low);
    }
    const range = hi - lo;
    rawK[i] = range === 0 ? 50 : ((candles[i].close - lo) / range) * 100;
  }
  const defined = rawK.map((v) => (v === undefined ? 0 : v));
  const k = sma(defined, smooth).map((v, i) => (rawK[i] === undefined ? undefined : v));
  const kDefined = k.map((v) => (v === undefined ? 0 : (v as number)));
  const d = sma(kDefined, smooth).map((v, i) => (k[i] === undefined ? undefined : v));
  return { k, d };
}

// SuperTrend — ATR-banded trend line. Returns line value and direction (+1 up / -1 down).
export function supertrend(
  candles: Candle[],
  period: number,
  mult: number
): { line: Series; dir: (number | undefined)[] } {
  const a = atr(candles, period);
  const line: Series = new Array(candles.length).fill(undefined);
  const dir: (number | undefined)[] = new Array(candles.length).fill(undefined);
  let prevUpper = 0;
  let prevLower = 0;
  let prevDir = 1;
  for (let i = 0; i < candles.length; i++) {
    if (a[i] === undefined) continue;
    const hl2 = (candles[i].high + candles[i].low) / 2;
    const atrv = a[i] as number;
    let upper = hl2 + mult * atrv;
    let lower = hl2 - mult * atrv;
    const close = candles[i].close;
    const prevClose = candles[i - 1]?.close ?? close;
    if (prevUpper && upper > prevUpper && prevClose <= prevUpper) upper = prevUpper;
    if (prevLower && lower < prevLower && prevClose >= prevLower) lower = prevLower;
    let d = prevDir;
    if (close > prevUpper) d = 1;
    else if (close < prevLower) d = -1;
    dir[i] = d;
    line[i] = d === 1 ? lower : upper;
    prevUpper = upper;
    prevLower = lower;
    prevDir = d;
  }
  return { line, dir };
}

// Keltner channels — EMA mid with ATR-scaled bands.
export function keltner(
  candles: Candle[],
  period: number,
  mult: number
): { upper: Series; middle: Series; lower: Series } {
  const close = candles.map((c) => c.close);
  const middle = ema(close, period);
  const a = atr(candles, period);
  const upper: Series = middle.map((m, i) =>
    m !== undefined && a[i] !== undefined ? (m as number) + mult * (a[i] as number) : undefined
  );
  const lower: Series = middle.map((m, i) =>
    m !== undefined && a[i] !== undefined ? (m as number) - mult * (a[i] as number) : undefined
  );
  return { upper, middle, lower };
}

// ADX with directional indicators (+DI / −DI), Wilder-style smoothing.
export function adx(
  candles: Candle[],
  period: number
): { adx: Series; plusDI: Series; minusDI: Series } {
  const len = candles.length;
  const plusDM: number[] = new Array(len).fill(0);
  const minusDM: number[] = new Array(len).fill(0);
  const tr: number[] = new Array(len).fill(0);
  for (let i = 1; i < len; i++) {
    const up = candles[i].high - candles[i - 1].high;
    const down = candles[i - 1].low - candles[i].low;
    plusDM[i] = up > down && up > 0 ? up : 0;
    minusDM[i] = down > up && down > 0 ? down : 0;
    const prevClose = candles[i - 1].close;
    tr[i] = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - prevClose),
      Math.abs(candles[i].low - prevClose)
    );
  }
  const smooth = (arr: number[]): number[] => {
    const out = new Array(len).fill(0);
    let sum = 0;
    for (let i = 1; i <= period && i < len; i++) sum += arr[i];
    if (period < len) out[period] = sum;
    for (let i = period + 1; i < len; i++) out[i] = out[i - 1] - out[i - 1] / period + arr[i];
    return out;
  };
  const trS = smooth(tr);
  const pdmS = smooth(plusDM);
  const mdmS = smooth(minusDM);
  const plusDI: Series = new Array(len).fill(undefined);
  const minusDI: Series = new Array(len).fill(undefined);
  const dx: number[] = new Array(len).fill(0);
  for (let i = period; i < len; i++) {
    const pdi = trS[i] ? (100 * pdmS[i]) / trS[i] : 0;
    const mdi = trS[i] ? (100 * mdmS[i]) / trS[i] : 0;
    plusDI[i] = pdi;
    minusDI[i] = mdi;
    const sum = pdi + mdi;
    dx[i] = sum ? (100 * Math.abs(pdi - mdi)) / sum : 0;
  }
  const adxOut: Series = new Array(len).fill(undefined);
  let seed = 0;
  const start = period * 2;
  for (let i = period; i < start && i < len; i++) seed += dx[i];
  if (start < len) {
    adxOut[start] = seed / period;
    for (let i = start + 1; i < len; i++)
      adxOut[i] = ((adxOut[i - 1] as number) * (period - 1) + dx[i]) / period;
  }
  return { adx: adxOut, plusDI, minusDI };
}
