import type { StrategyConfig, StrategyKind, Side } from "./types";
import { DEFAULT_PARAMS, DEFAULT_RISK, defaultConfig } from "./defaults";
import { SYMBOLS } from "./data";
import { strategyMeta } from "./strategies";

// ─────────────────────────────────────────────────────────────────────────
// "AI Copilot" — a deterministic natural-language strategy compiler.
//
// In the real product an LLM turns a prompt into a strategy spec. Here we run a
// transparent keyword/intent parser so the playground works fully offline. It
// reads the prompt for asset, direction, style, regime and risk cues and emits
// a complete StrategyConfig plus a hypothesis + rationale.
// ─────────────────────────────────────────────────────────────────────────

interface Intent {
  config: StrategyConfig;
  hypothesis: string;
  rationale: string;
  steps: string[];
}

export const PROMPT_SUGGESTIONS = [
  "Give me a BTC trend strategy that works in bear markets",
  "Mean reversion on ETH using RSI, tight stop loss",
  "Momentum breakout for NVDA on the daily",
  "Long-only MACD swing strategy for AAPL with 3x leverage",
  "Fade Bollinger band extremes on SOL, both directions",
];

export function compilePrompt(prompt: string): Intent {
  const text = prompt.toLowerCase();
  const cfg = defaultConfig();
  cfg.params = { ...DEFAULT_PARAMS };
  cfg.risk = { ...DEFAULT_RISK };
  const steps: string[] = [];

  // ── asset detection ──────────────────────────────────────────────────
  const sym =
    SYMBOLS.find((s) => text.includes(s.symbol.toLowerCase())) ||
    SYMBOLS.find((s) => text.includes(s.name.toLowerCase().split(" ")[0])) ||
    matchAlias(text);
  if (sym) {
    cfg.symbol = sym.symbol;
    steps.push(`Detected target market → ${sym.symbol} (${sym.assetClass})`);
  } else {
    steps.push("No explicit market found → defaulting to BTCUSD");
  }

  // ── timeframe ────────────────────────────────────────────────────────
  if (/\b(daily|1d|day)\b/.test(text)) cfg.timeframe = "1d";
  else if (/\b(4h|swing|4 hour)\b/.test(text)) cfg.timeframe = "4h";
  else if (/\b(1h|hourly|scalp|intraday)\b/.test(text)) cfg.timeframe = "1h";
  steps.push(`Timeframe → ${cfg.timeframe}`);

  // ── direction ────────────────────────────────────────────────────────
  let side: Side = "both";
  if (/\blong[- ]?only\b|\bonly long\b/.test(text)) side = "long";
  else if (/\bshort[- ]?only\b|\bonly short\b/.test(text)) side = "short";
  else if (/\bboth\b|long and short|both direction/.test(text)) side = "both";
  else if (/\bbear\b|\bdownside\b|\bcrash\b/.test(text)) side = "both";
  else if (/\bbull\b|\buptrend\b/.test(text)) side = "long";
  else side = "long";
  cfg.side = side;
  steps.push(`Direction → ${side}`);

  // ── strategy family ──────────────────────────────────────────────────
  let kind: StrategyKind = "sma_cross";
  if (/\bsupertrend\b|\bsuper trend\b/.test(text)) kind = "supertrend";
  else if (/\bstochastic\b|\bstoch\b/.test(text)) kind = "stochastic";
  else if (/\bkeltner\b/.test(text)) kind = "keltner";
  else if (/\badx\b|\bdirectional\b|\bdmi\b/.test(text)) kind = "adx_trend";
  else if (/\brsi\b/.test(text)) kind = "rsi_reversion";
  else if (/\bmacd\b/.test(text)) kind = "macd";
  else if (/\bbollinger\b|\bbands?\b|\bfade\b/.test(text)) kind = "bollinger";
  else if (/\bbreakout\b|\bchannel\b/.test(text)) kind = "breakout";
  else if (/\bdonchian\b|\bturtle\b/.test(text)) kind = "donchian";
  else if (/\bmean[- ]?revert|\breversion\b|\boversold\b|\boverbought\b/.test(text)) kind = "rsi_reversion";
  else if (/\bmomentum\b|\btrend\b|\bfollow\b|\bema\b/.test(text)) kind = /\bema\b/.test(text) ? "ema_cross" : "sma_cross";
  cfg.kind = kind;
  cfg.name = strategyMeta(kind).label;
  steps.push(`Selected edge → ${strategyMeta(kind).label} (${strategyMeta(kind).family})`);

  // ── regime adaptation: "works in bear markets" → enable shorts + faster MAs
  if (/\bbear\b|\bdownside\b|\bcrash\b|\bdefensive\b/.test(text)) {
    cfg.side = "both";
    cfg.params.fast = 9;
    cfg.params.slow = 21;
    cfg.risk.stopLossPct = 6;
    steps.push("Bear-market aware → enabled shorts, faster MAs, 6% protective stop");
  }

  // ── risk cues ────────────────────────────────────────────────────────
  const lev = text.match(/(\d+(?:\.\d+)?)\s*x\b/);
  if (lev) {
    cfg.risk.leverage = clamp(parseFloat(lev[1]), 1, 10);
    steps.push(`Leverage → ${cfg.risk.leverage}x`);
  }
  if (/\btight stop|tight risk\b/.test(text)) {
    cfg.risk.stopLossPct = 3;
    steps.push("Tight stop requested → 3% stop loss");
  } else if (/\bstop loss|\bstop\b/.test(text) && cfg.risk.stopLossPct === 0) {
    cfg.risk.stopLossPct = 5;
    steps.push("Stop loss → 5%");
  }
  if (/\btake profit|\btarget\b/.test(text)) {
    cfg.risk.takeProfitPct = 10;
    steps.push("Take profit → 10%");
  }
  if (/\bconservative\b|\blow risk\b/.test(text)) {
    cfg.risk.positionPct = 50;
    steps.push("Conservative sizing → 50% of equity per trade");
  } else if (/\baggressive\b|\bhigh risk\b/.test(text)) {
    cfg.risk.positionPct = 100;
    cfg.risk.leverage = Math.max(cfg.risk.leverage, 2);
    steps.push("Aggressive sizing → full equity, ≥2x leverage");
  }

  const family = strategyMeta(kind).family;
  const hypothesis = buildHypothesis(cfg, family, text);
  const rationale = buildRationale(cfg, family);

  cfg.hypothesis = hypothesis;
  cfg.rationale = rationale;

  return { config: cfg, hypothesis, rationale, steps };
}

function matchAlias(text: string) {
  const aliases: Record<string, string> = {
    bitcoin: "BTCUSD",
    btc: "BTCUSD",
    ethereum: "ETHUSD",
    eth: "ETHUSD",
    solana: "SOLUSD",
    sol: "SOLUSD",
    apple: "AAPL",
    tesla: "TSLA",
    nvidia: "NVDA",
    "s&p": "SPX",
    sp500: "SPX",
    euro: "EURUSD",
    gold: "GOLD",
  };
  for (const k in aliases) if (text.includes(k)) return SYMBOLS.find((s) => s.symbol === aliases[k]);
  return undefined;
}

function buildHypothesis(cfg: StrategyConfig, family: string, text: string): string {
  const regime = /\bbear\b/.test(text)
    ? "across both bull and bear regimes"
    : cfg.side === "long"
    ? "while the asset is in an established uptrend"
    : "in both trending directions";
  if (family === "Mean Reversion")
    return `${cfg.symbol} tends to overshoot and revert. Capturing reversion from statistical extremes ${regime} should yield a positive expectancy after costs.`;
  if (family === "Breakout")
    return `${cfg.symbol} exhibits autocorrelation after volatility expansion. Entering on confirmed range breaks ${regime} should capture the resulting trend leg.`;
  if (family === "Momentum")
    return `Momentum in ${cfg.symbol} persists long enough that a ${cfg.timeframe} momentum signal ${regime} produces tradable edge net of fees.`;
  return `${cfg.symbol} trends persist on the ${cfg.timeframe} timeframe. A moving-average trend filter ${regime} should keep the strategy on the right side of the move.`;
}

function buildRationale(cfg: StrategyConfig, family: string): string {
  const p = cfg.params;
  const parts: string[] = [];
  if (cfg.kind === "sma_cross" || cfg.kind === "ema_cross")
    parts.push(`Uses a ${p.fast}/${p.slow} ${cfg.kind === "ema_cross" ? "EMA" : "SMA"} crossover as the trend trigger.`);
  if (cfg.kind === "macd") parts.push(`MACD(${p.fast},${p.slow},${p.signal}) line/signal cross drives entries.`);
  if (cfg.kind === "rsi_reversion") parts.push(`RSI(${p.rsiPeriod}) buys below ${p.rsiBuy}, sells above ${p.rsiSell}, exits at the 50 midline.`);
  if (cfg.kind === "bollinger") parts.push(`Fades closes outside the ${p.bbPeriod}/${p.bbStd}σ Bollinger bands back to the mean.`);
  if (cfg.kind === "breakout" || cfg.kind === "donchian") parts.push(`Trades ${p.channel}-bar Donchian channel breaks.`);
  if (cfg.kind === "supertrend") parts.push(`Flips with the SuperTrend(${p.stAtrPeriod}, ${p.stMult}×ATR) line.`);
  if (cfg.kind === "stochastic") parts.push(`Stochastic(${p.stochPeriod}) fades below ${p.stochBuy} / above ${p.stochSell}.`);
  if (cfg.kind === "keltner") parts.push(`Breaks of the ${p.kcPeriod}/${p.kcMult}×ATR Keltner channel drive entries.`);
  if (cfg.kind === "adx_trend") parts.push(`+DI/−DI direction filtered by ADX(${p.adxPeriod}) ≥ ${p.adxThreshold}.`);
  const sizing = cfg.risk.sizingModel === "volTarget" ? `volatility targeting ${cfg.risk.riskPerTradePct}% risk/trade` : cfg.risk.sizingModel === "kelly" ? `${cfg.risk.kellyFraction}× fractional Kelly` : `${cfg.risk.positionPct}% of equity`;
  parts.push(`Sizing uses ${sizing} at ${cfg.risk.leverage}x.`);
  if (cfg.risk.atrTrailMult > 0) parts.push(`${cfg.risk.atrTrailMult}×ATR trailing stop.`);
  if (cfg.risk.trendFilter !== "none") parts.push(`Regime-filtered to trade ${cfg.risk.trendFilter} the ${cfg.risk.trendMaPeriod}-period trend.`);
  if (cfg.risk.stopLossPct) parts.push(`Protective stop at ${cfg.risk.stopLossPct}%.`);
  if (cfg.risk.takeProfitPct) parts.push(`Target at ${cfg.risk.takeProfitPct}%.`);
  parts.push(`Costs modelled at ${cfg.risk.feeBps}bps fee + ${cfg.risk.slippageBps}bps slippage per side.`);
  return parts.join(" ");
}

function clamp(x: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, x));
}
