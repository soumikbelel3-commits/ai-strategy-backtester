import type { StrategyConfig } from "./types";
import { defaultConfig } from "./defaults";

// ─────────────────────────────────────────────────────────────────────────
// Curated example strategies for the Marketplace panel. Each is a complete,
// runnable config; the panel backtests them live to build a leaderboard.
// ─────────────────────────────────────────────────────────────────────────

export interface MarketItem {
  config: StrategyConfig;
  author: string;
  blurb: string;
}

function build(over: Partial<StrategyConfig> & { symbol: string }): StrategyConfig {
  const base = defaultConfig(over.symbol);
  return {
    ...base,
    ...over,
    params: { ...base.params, ...(over.params ?? {}) },
    risk: { ...base.risk, ...(over.risk ?? {}) },
  };
}

export const MARKETPLACE: MarketItem[] = [
  {
    author: "@quantkit",
    blurb: "ATR-banded SuperTrend rider with a trailing stop — rides crypto momentum.",
    config: build({
      symbol: "BTCUSD",
      name: "BTC SuperTrend Rider",
      kind: "supertrend",
      timeframe: "4h",
      side: "both",
      params: { stAtrPeriod: 10, stMult: 3 } as any,
      risk: { atrTrailMult: 3, sizingModel: "volTarget", riskPerTradePct: 1.5 } as any,
    }),
  },
  {
    author: "@meanrevert",
    blurb: "Fades RSI extremes on ETH and exits back at the mean. Tight risk.",
    config: build({
      symbol: "ETHUSD",
      name: "ETH RSI Reversion",
      kind: "rsi_reversion",
      timeframe: "1h",
      side: "both",
      params: { rsiPeriod: 14, rsiBuy: 28, rsiSell: 72 } as any,
      risk: { stopLossPct: 3 } as any,
    }),
  },
  {
    author: "@trendfollow",
    blurb: "Donchian breakout on NVDA, filtered to trade only with the 200-trend.",
    config: build({
      symbol: "NVDA",
      name: "NVDA Channel Breakout",
      kind: "donchian",
      timeframe: "1d",
      side: "long",
      params: { channel: 30 } as any,
      risk: { trendFilter: "with", trendMaPeriod: 100, atrTrailMult: 4 } as any,
    }),
  },
  {
    author: "@deltaone",
    blurb: "Keltner channel breakout on Solana with volatility-target sizing.",
    config: build({
      symbol: "SOLUSD",
      name: "SOL Keltner Breakout",
      kind: "keltner",
      timeframe: "4h",
      side: "both",
      params: { kcPeriod: 20, kcMult: 2 } as any,
      risk: { sizingModel: "volTarget", riskPerTradePct: 2 } as any,
    }),
  },
  {
    author: "@swingdesk",
    blurb: "Classic MACD signal-cross swing trade on Apple, long-only.",
    config: build({
      symbol: "AAPL",
      name: "AAPL MACD Swing",
      kind: "macd",
      timeframe: "1d",
      side: "long",
      params: { fast: 12, slow: 26, signal: 9 } as any,
    }),
  },
  {
    author: "@goldbug",
    blurb: "Slow/fast EMA trend on gold — smooth, low-turnover.",
    config: build({
      symbol: "GOLD",
      name: "Gold EMA Trend",
      kind: "ema_cross",
      timeframe: "1d",
      side: "long",
      params: { fast: 20, slow: 50 } as any,
    }),
  },
  {
    author: "@dmiquant",
    blurb: "+DI/−DI direction filtered by ADX strength on EUR/USD.",
    config: build({
      symbol: "EURUSD",
      name: "EURUSD ADX Trend",
      kind: "adx_trend",
      timeframe: "4h",
      side: "both",
      params: { adxPeriod: 14, adxThreshold: 22 } as any,
    }),
  },
  {
    author: "@fadethedip",
    blurb: "Stochastic oscillator fade on Tesla — buys oversold, sells overbought.",
    config: build({
      symbol: "TSLA",
      name: "TSLA Stochastic Fade",
      kind: "stochastic",
      timeframe: "4h",
      side: "both",
      params: { stochPeriod: 14, stochSmooth: 3, stochBuy: 20, stochSell: 80 } as any,
      risk: { stopLossPct: 5 } as any,
    }),
  },
  {
    author: "@indexer",
    blurb: "Dual-SMA trend on the S&P 500, trend-filtered. The boring one that works.",
    config: build({
      symbol: "SPX",
      name: "SPX Dual-SMA Trend",
      kind: "sma_cross",
      timeframe: "1d",
      side: "long",
      params: { fast: 50, slow: 200 } as any,
      risk: { trendFilter: "with", trendMaPeriod: 200 } as any,
    }),
  },
];
