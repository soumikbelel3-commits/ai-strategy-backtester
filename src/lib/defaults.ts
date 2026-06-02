import type { RiskRules, StrategyConfig, StrategyKind, StrategyParams } from "./types";
import { strategyMeta } from "./strategies";

export const DEFAULT_PARAMS: StrategyParams = {
  fast: 12,
  slow: 26,
  signal: 9,
  rsiPeriod: 14,
  rsiBuy: 30,
  rsiSell: 70,
  bbPeriod: 20,
  bbStd: 2,
  channel: 20,
  atrPeriod: 14,
  stAtrPeriod: 10,
  stMult: 3,
  stochPeriod: 14,
  stochSmooth: 3,
  stochBuy: 20,
  stochSell: 80,
  kcPeriod: 20,
  kcMult: 2,
  adxPeriod: 14,
  adxThreshold: 25,
};

export const DEFAULT_RISK: RiskRules = {
  positionPct: 100,
  stopLossPct: 0,
  takeProfitPct: 0,
  leverage: 1,
  feeBps: 5,
  slippageBps: 2,
  sizingModel: "fixed",
  riskPerTradePct: 1.5,
  kellyFraction: 0.5,
  atrTrailMult: 0,
  maxBars: 0,
  trendFilter: "none",
  trendMaPeriod: 200,
};

export function defaultConfig(symbol = "BTCUSD"): StrategyConfig {
  return {
    name: "SMA Crossover",
    kind: "sma_cross",
    side: "long",
    symbol,
    timeframe: "4h",
    params: { ...DEFAULT_PARAMS },
    risk: { ...DEFAULT_RISK },
  };
}

export function configForKind(base: StrategyConfig, kind: StrategyKind): StrategyConfig {
  return {
    ...base,
    kind,
    name: strategyMeta(kind).label,
    hypothesis: undefined,
    rationale: undefined,
  };
}
