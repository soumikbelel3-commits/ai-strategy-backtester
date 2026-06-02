import type { Candle, StrategyConfig, StrategyKind } from "./types";
import {
  adx,
  bollinger,
  donchian,
  ema,
  keltner,
  macd,
  rsi,
  sma,
  stochastic,
  supertrend,
} from "./indicators";

// ─────────────────────────────────────────────────────────────────────────
// Signal generation.
//
// Each strategy produces a desired *position* per bar: +1 (long), -1 (short)
// or 0 (flat). The engine reads these and simulates fills on the next bar's
// open to avoid look-ahead bias. An optional long-MA regime filter can gate
// the raw signal (trade only with, or against, the prevailing trend).
// ─────────────────────────────────────────────────────────────────────────

export interface StrategyMeta {
  kind: StrategyKind;
  label: string;
  blurb: string;
  family: "Trend" | "Mean Reversion" | "Momentum" | "Breakout";
}

export const STRATEGY_LIBRARY: StrategyMeta[] = [
  { kind: "sma_cross", label: "SMA Crossover", blurb: "Fast SMA crosses slow SMA — classic trend follower.", family: "Trend" },
  { kind: "ema_cross", label: "EMA Crossover", blurb: "Exponential MA cross, faster to react than SMA.", family: "Trend" },
  { kind: "supertrend", label: "SuperTrend", blurb: "ATR-banded trend flip system, popular for crypto.", family: "Trend" },
  { kind: "macd", label: "MACD Signal", blurb: "MACD line crosses its signal line.", family: "Momentum" },
  { kind: "adx_trend", label: "ADX + DI Trend", blurb: "Directional movement with an ADX strength filter.", family: "Momentum" },
  { kind: "rsi_reversion", label: "RSI Mean Reversion", blurb: "Buy oversold, sell overbought RSI extremes.", family: "Mean Reversion" },
  { kind: "stochastic", label: "Stochastic Reversion", blurb: "Fade %K/%D extremes in the stochastic oscillator.", family: "Mean Reversion" },
  { kind: "bollinger", label: "Bollinger Reversion", blurb: "Fade moves outside the bands back to the mean.", family: "Mean Reversion" },
  { kind: "keltner", label: "Keltner Breakout", blurb: "Trade closes beyond ATR-scaled Keltner channels.", family: "Breakout" },
  { kind: "breakout", label: "Channel Breakout", blurb: "Enter on a break of the N-bar high / low.", family: "Breakout" },
  { kind: "donchian", label: "Donchian Trend", blurb: "Turtle-style channel breakout system.", family: "Breakout" },
];

export function strategyMeta(kind: StrategyKind): StrategyMeta {
  return STRATEGY_LIBRARY.find((s) => s.kind === kind) ?? STRATEGY_LIBRARY[0];
}

/** Returns target position per bar: 1 long, -1 short, 0 flat. */
export function generateSignals(candles: Candle[], cfg: StrategyConfig): number[] {
  const close = candles.map((c) => c.close);
  const p = cfg.params;
  const allowLong = cfg.side === "long" || cfg.side === "both";
  const allowShort = cfg.side === "short" || cfg.side === "both";
  const pos = new Array(candles.length).fill(0);

  // regime filter line
  const regime = cfg.risk.trendFilter !== "none" ? sma(close, cfg.risk.trendMaPeriod) : null;
  const gate = (i: number, raw: number): number => {
    let v = raw;
    if (v > 0 && !allowLong) v = 0;
    if (v < 0 && !allowShort) v = 0;
    if (v !== 0 && regime && regime[i] !== undefined) {
      const up = close[i] > (regime[i] as number); // uptrend?
      if (cfg.risk.trendFilter === "with") {
        if (v > 0 && !up) v = 0;
        if (v < 0 && up) v = 0;
      } else if (cfg.risk.trendFilter === "against") {
        if (v > 0 && up) v = 0;
        if (v < 0 && !up) v = 0;
      }
    }
    return v;
  };

  switch (cfg.kind) {
    case "sma_cross":
    case "ema_cross": {
      const fn = cfg.kind === "sma_cross" ? sma : ema;
      const f = fn(close, p.fast);
      const s = fn(close, p.slow);
      for (let i = 0; i < candles.length; i++) {
        if (f[i] === undefined || s[i] === undefined) continue;
        pos[i] = gate(i, (f[i] as number) > (s[i] as number) ? 1 : -1);
      }
      break;
    }
    case "macd": {
      const m = macd(close, p.fast, p.slow, p.signal);
      for (let i = 0; i < candles.length; i++) {
        if (m.macd[i] === undefined || m.signal[i] === undefined) continue;
        pos[i] = gate(i, (m.macd[i] as number) > (m.signal[i] as number) ? 1 : -1);
      }
      break;
    }
    case "supertrend": {
      const st = supertrend(candles, p.stAtrPeriod, p.stMult);
      for (let i = 0; i < candles.length; i++) {
        if (st.dir[i] === undefined) continue;
        pos[i] = gate(i, st.dir[i] as number);
      }
      break;
    }
    case "adx_trend": {
      const a = adx(candles, p.adxPeriod);
      let cur = 0;
      for (let i = 0; i < candles.length; i++) {
        if (a.adx[i] === undefined) continue;
        const strong = (a.adx[i] as number) >= p.adxThreshold;
        if (strong) cur = (a.plusDI[i] as number) > (a.minusDI[i] as number) ? 1 : -1;
        else cur = 0; // no trend → flat
        pos[i] = gate(i, cur);
      }
      break;
    }
    case "rsi_reversion": {
      const r = rsi(close, p.rsiPeriod);
      let cur = 0;
      for (let i = 0; i < candles.length; i++) {
        const v = r[i];
        if (v === undefined) continue;
        if (v < p.rsiBuy) cur = 1;
        else if (v > p.rsiSell) cur = -1;
        else if ((cur === 1 && v > 50) || (cur === -1 && v < 50)) cur = 0;
        pos[i] = gate(i, cur);
      }
      break;
    }
    case "stochastic": {
      const st = stochastic(candles, p.stochPeriod, p.stochSmooth);
      let cur = 0;
      for (let i = 0; i < candles.length; i++) {
        if (st.k[i] === undefined || st.d[i] === undefined) continue;
        const k = st.k[i] as number;
        if (k < p.stochBuy) cur = 1;
        else if (k > p.stochSell) cur = -1;
        else if ((cur === 1 && k > 50) || (cur === -1 && k < 50)) cur = 0;
        pos[i] = gate(i, cur);
      }
      break;
    }
    case "bollinger": {
      const b = bollinger(close, p.bbPeriod, p.bbStd);
      let cur = 0;
      for (let i = 0; i < candles.length; i++) {
        if (b.middle[i] === undefined) continue;
        const c = close[i];
        if (c < (b.lower[i] as number)) cur = 1;
        else if (c > (b.upper[i] as number)) cur = -1;
        else if ((cur === 1 && c >= (b.middle[i] as number)) || (cur === -1 && c <= (b.middle[i] as number))) cur = 0;
        pos[i] = gate(i, cur);
      }
      break;
    }
    case "keltner": {
      const kc = keltner(candles, p.kcPeriod, p.kcMult);
      let cur = 0;
      for (let i = 0; i < candles.length; i++) {
        if (kc.middle[i] === undefined) continue;
        const c = close[i];
        if (c > (kc.upper[i] as number)) cur = 1;
        else if (c < (kc.lower[i] as number)) cur = -1;
        else if ((cur === 1 && c < (kc.middle[i] as number)) || (cur === -1 && c > (kc.middle[i] as number))) cur = 0;
        pos[i] = gate(i, cur);
      }
      break;
    }
    case "breakout":
    case "donchian": {
      const ch = donchian(candles, p.channel);
      let cur = 0;
      for (let i = 0; i < candles.length; i++) {
        if (ch.upper[i] === undefined) continue;
        if (candles[i].close > (ch.upper[i] as number)) cur = 1;
        else if (candles[i].close < (ch.lower[i] as number)) cur = -1;
        if (cfg.kind === "breakout") {
          const mid = ((ch.upper[i] as number) + (ch.lower[i] as number)) / 2;
          if ((cur === 1 && candles[i].close < mid) || (cur === -1 && candles[i].close > mid)) cur = 0;
        }
        pos[i] = gate(i, cur);
      }
      break;
    }
  }

  return pos;
}

// Indicator overlays for the chart, per strategy kind.
export interface Overlay {
  label: string;
  color: string;
  data: { time: number; value: number }[];
}

export function buildOverlays(candles: Candle[], cfg: StrategyConfig): Overlay[] {
  const close = candles.map((c) => c.close);
  const p = cfg.params;
  const time = (i: number) => candles[i].time;
  const pack = (label: string, color: string, series: (number | undefined)[]): Overlay => ({
    label,
    color,
    data: series
      .map((v, i) => (v === undefined ? null : { time: time(i), value: v as number }))
      .filter(Boolean) as { time: number; value: number }[],
  });

  const overlays: Overlay[] = [];
  switch (cfg.kind) {
    case "sma_cross":
      overlays.push(pack(`SMA ${p.fast}`, "#6e9fff", sma(close, p.fast)), pack(`SMA ${p.slow}`, "#f5a623", sma(close, p.slow)));
      break;
    case "ema_cross":
      overlays.push(pack(`EMA ${p.fast}`, "#6e9fff", ema(close, p.fast)), pack(`EMA ${p.slow}`, "#f5a623", ema(close, p.slow)));
      break;
    case "supertrend": {
      const st = supertrend(candles, p.stAtrPeriod, p.stMult);
      overlays.push(pack("SuperTrend", "#1fd17a", st.line));
      break;
    }
    case "bollinger": {
      const b = bollinger(close, p.bbPeriod, p.bbStd);
      overlays.push(pack("BB Upper", "#9a9aa6", b.upper), pack("BB Mid", "#6e9fff", b.middle), pack("BB Lower", "#9a9aa6", b.lower));
      break;
    }
    case "keltner": {
      const kc = keltner(candles, p.kcPeriod, p.kcMult);
      overlays.push(pack("KC Upper", "#9a9aa6", kc.upper), pack("KC Mid", "#6e9fff", kc.middle), pack("KC Lower", "#9a9aa6", kc.lower));
      break;
    }
    case "breakout":
    case "donchian": {
      const ch = donchian(candles, p.channel);
      overlays.push(pack(`High ${p.channel}`, "#1fd17a", ch.upper), pack(`Low ${p.channel}`, "#ff5a6a", ch.lower));
      break;
    }
  }

  // optional regime filter overlay
  if (cfg.risk.trendFilter !== "none") {
    overlays.push(pack(`Regime SMA ${cfg.risk.trendMaPeriod}`, "#c98aff", sma(close, cfg.risk.trendMaPeriod)));
  }
  return overlays;
}
