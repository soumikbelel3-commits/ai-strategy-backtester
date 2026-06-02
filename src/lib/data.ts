import type { Candle, SymbolMeta, Timeframe } from "./types";

// ─────────────────────────────────────────────────────────────────────────
// Deterministic synthetic market data.
//
// We use a seeded PRNG so every (symbol, timeframe) pair produces a stable,
// reproducible price series — backtests are repeatable across reloads.
// The generator blends regime-switching drift, stochastic volatility and
// fat-tailed jumps so the candles "feel" like a real market.
// ─────────────────────────────────────────────────────────────────────────

export const SYMBOLS: SymbolMeta[] = [
  { symbol: "BTCUSD", name: "Bitcoin", assetClass: "Crypto", basePrice: 42000, annualDrift: 0.55, annualVol: 0.72, tickPrefix: "$" },
  { symbol: "ETHUSD", name: "Ethereum", assetClass: "Crypto", basePrice: 2300, annualDrift: 0.48, annualVol: 0.85, tickPrefix: "$" },
  { symbol: "SOLUSD", name: "Solana", assetClass: "Crypto", basePrice: 98, annualDrift: 0.62, annualVol: 1.05, tickPrefix: "$" },
  { symbol: "AAPL", name: "Apple Inc.", assetClass: "US Equities", basePrice: 178, annualDrift: 0.18, annualVol: 0.27, tickPrefix: "$" },
  { symbol: "TSLA", name: "Tesla Inc.", assetClass: "US Equities", basePrice: 242, annualDrift: 0.22, annualVol: 0.55, tickPrefix: "$" },
  { symbol: "NVDA", name: "NVIDIA Corp.", assetClass: "US Equities", basePrice: 495, annualDrift: 0.40, annualVol: 0.48, tickPrefix: "$" },
  { symbol: "SPX", name: "S&P 500 Index", assetClass: "Index", basePrice: 4780, annualDrift: 0.11, annualVol: 0.16, tickPrefix: "" },
  { symbol: "EURUSD", name: "Euro / US Dollar", assetClass: "Forex", basePrice: 1.085, annualDrift: 0.01, annualVol: 0.08, tickPrefix: "" },
  { symbol: "GOLD", name: "Gold Spot", assetClass: "Futures", basePrice: 2040, annualDrift: 0.09, annualVol: 0.15, tickPrefix: "$" },
];

export function getSymbolMeta(symbol: string): SymbolMeta {
  return SYMBOLS.find((s) => s.symbol === symbol) ?? SYMBOLS[0];
}

export const TIMEFRAMES: { id: Timeframe; label: string; barsPerYear: number; seconds: number }[] = [
  { id: "1h", label: "1H", barsPerYear: 24 * 365, seconds: 3600 },
  { id: "4h", label: "4H", barsPerYear: 6 * 365, seconds: 4 * 3600 },
  { id: "1d", label: "1D", barsPerYear: 365, seconds: 24 * 3600 },
];

export function tfMeta(tf: Timeframe) {
  return TIMEFRAMES.find((t) => t.id === tf)!;
}

// Mulberry32 — tiny, fast, deterministic PRNG.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Box–Muller standard normal
function gauss(rand: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const BAR_COUNT = 720; // ~bars rendered per series

/**
 * Generate a deterministic OHLC series for a symbol/timeframe.
 */
export function generateCandles(symbol: string, timeframe: Timeframe): Candle[] {
  const meta = getSymbolMeta(symbol);
  const tf = tfMeta(timeframe);
  const rand = mulberry32(hashSeed(`${symbol}:${timeframe}`));

  const dt = 1 / tf.barsPerYear; // year fraction per bar
  const sqrtDt = Math.sqrt(dt);

  const candles: Candle[] = [];
  let price = meta.basePrice;

  // Regime state: alternates bull / chop / bear with stochastic vol.
  let regimeDrift = meta.annualDrift;
  let regimeVol = meta.annualVol;
  let regimeLeft = 40 + Math.floor(rand() * 80);

  const now = Math.floor(Date.now() / 1000);
  const startTime = now - BAR_COUNT * tf.seconds;

  for (let i = 0; i < BAR_COUNT; i++) {
    if (regimeLeft <= 0) {
      const roll = rand();
      // bull / sideways / bear regimes
      if (roll < 0.4) regimeDrift = meta.annualDrift * (0.8 + rand());
      else if (roll < 0.72) regimeDrift = meta.annualDrift * (rand() - 0.2);
      else regimeDrift = -meta.annualDrift * (0.4 + rand() * 0.9);
      regimeVol = meta.annualVol * (0.65 + rand() * 0.9);
      regimeLeft = 35 + Math.floor(rand() * 90);
    }
    regimeLeft--;

    const open = price;
    // GBM step with occasional fat-tailed jump
    let shock = gauss(rand);
    if (rand() < 0.012) shock += (rand() < 0.5 ? -1 : 1) * (2.5 + rand() * 3);
    const ret = (regimeDrift - 0.5 * regimeVol * regimeVol) * dt + regimeVol * sqrtDt * shock;
    let close = open * Math.exp(ret);

    // intrabar range scaled by vol
    const range = open * regimeVol * sqrtDt * (0.6 + rand() * 1.4);
    const high = Math.max(open, close) + range * rand() * 0.6;
    const low = Math.min(open, close) - range * rand() * 0.6;
    const volume = (meta.basePrice / price) * (1000 + rand() * 4000) * (1 + Math.abs(shock));

    const decimals = price < 5 ? 4 : price < 1000 ? 2 : 2;
    candles.push({
      time: startTime + i * tf.seconds,
      open: round(open, decimals),
      high: round(Math.max(high, open, close), decimals),
      low: round(Math.min(low, open, close), decimals),
      close: round(close, decimals),
      volume: Math.round(volume),
    });
    price = close;
  }

  return candles;
}

function round(x: number, d: number): number {
  const p = Math.pow(10, d);
  return Math.round(x * p) / p;
}
