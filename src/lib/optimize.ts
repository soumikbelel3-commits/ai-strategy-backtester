import type {
  Candle,
  ObjectiveKey,
  OptimizeAxis,
  OptimizeCell,
  OptimizeResult,
  StrategyConfig,
  StrategyKind,
  StrategyParams,
} from "./types";
import { runBacktest } from "./engine";

// ─────────────────────────────────────────────────────────────────────────
// Parameter optimization — exhaustive grid search over 1 or 2 parameters.
// For every combination we run a full backtest and score it by the chosen
// objective, returning a grid that the UI renders as a heatmap + ranked table.
// ─────────────────────────────────────────────────────────────────────────

export interface ParamDomain {
  param: keyof StrategyParams;
  label: string;
  from: number;
  to: number;
  step: number;
}

// Sensible sweep domains per parameter.
const DOMAINS: Record<string, ParamDomain> = {
  fast: { param: "fast", label: "Fast period", from: 4, to: 30, step: 2 },
  slow: { param: "slow", label: "Slow period", from: 20, to: 120, step: 10 },
  signal: { param: "signal", label: "Signal period", from: 4, to: 18, step: 2 },
  rsiPeriod: { param: "rsiPeriod", label: "RSI period", from: 6, to: 28, step: 2 },
  rsiBuy: { param: "rsiBuy", label: "RSI buy", from: 10, to: 40, step: 5 },
  rsiSell: { param: "rsiSell", label: "RSI sell", from: 60, to: 90, step: 5 },
  bbPeriod: { param: "bbPeriod", label: "BB period", from: 10, to: 40, step: 5 },
  bbStd: { param: "bbStd", label: "BB σ", from: 1.5, to: 3, step: 0.5 },
  channel: { param: "channel", label: "Channel", from: 10, to: 80, step: 10 },
  stAtrPeriod: { param: "stAtrPeriod", label: "ST ATR", from: 6, to: 20, step: 2 },
  stMult: { param: "stMult", label: "ST mult", from: 1.5, to: 5, step: 0.5 },
  stochPeriod: { param: "stochPeriod", label: "Stoch period", from: 6, to: 28, step: 2 },
  kcPeriod: { param: "kcPeriod", label: "KC period", from: 10, to: 40, step: 5 },
  kcMult: { param: "kcMult", label: "KC mult", from: 1, to: 3.5, step: 0.5 },
  adxPeriod: { param: "adxPeriod", label: "ADX period", from: 8, to: 28, step: 2 },
  adxThreshold: { param: "adxThreshold", label: "ADX thresh", from: 15, to: 40, step: 5 },
};

// Which params are meaningful to optimize for each strategy kind.
const KIND_PARAMS: Record<StrategyKind, (keyof StrategyParams)[]> = {
  sma_cross: ["fast", "slow"],
  ema_cross: ["fast", "slow"],
  macd: ["fast", "slow", "signal"],
  supertrend: ["stAtrPeriod", "stMult"],
  adx_trend: ["adxPeriod", "adxThreshold"],
  rsi_reversion: ["rsiPeriod", "rsiBuy", "rsiSell"],
  stochastic: ["stochPeriod", "stochSmooth"],
  bollinger: ["bbPeriod", "bbStd"],
  keltner: ["kcPeriod", "kcMult"],
  breakout: ["channel"],
  donchian: ["channel"],
};

export function optimizableParams(kind: StrategyKind): ParamDomain[] {
  return (KIND_PARAMS[kind] ?? ["fast", "slow"]).map(
    (p) => DOMAINS[p] ?? { param: p, label: String(p), from: 5, to: 30, step: 5 }
  );
}

export function paramDomain(param: keyof StrategyParams): ParamDomain {
  return DOMAINS[param] ?? { param, label: String(param), from: 5, to: 50, step: 5 };
}

export const OBJECTIVES: { key: ObjectiveKey; label: string }[] = [
  { key: "sharpe", label: "Sharpe" },
  { key: "totalReturnPct", label: "Total Return" },
  { key: "calmar", label: "Calmar" },
  { key: "profitFactor", label: "Profit Factor" },
];

function axisValues(a: OptimizeAxis): number[] {
  const out: number[] = [];
  for (let v = a.from; v <= a.to + 1e-9; v += a.step) out.push(round(v));
  return out;
}

function score(cfg: StrategyConfig, candles: Candle[], obj: ObjectiveKey): OptimizeCell["metric"] {
  const m = runBacktest(candles, cfg).metrics;
  const val = m[obj];
  return isFinite(val) ? val : 0;
}

export function runOptimization(
  candles: Candle[],
  base: StrategyConfig,
  xAxis: OptimizeAxis,
  objective: ObjectiveKey,
  yAxis?: OptimizeAxis
): OptimizeResult {
  const xs = axisValues(xAxis);
  const ys = yAxis ? axisValues(yAxis) : [undefined];
  const cells: OptimizeCell[] = [];
  let best: OptimizeCell | null = null;

  for (const y of ys) {
    for (const x of xs) {
      const params = { ...base.params, [xAxis.param]: x } as StrategyParams;
      if (yAxis && y !== undefined) params[yAxis.param] = y;
      const cfg = { ...base, params };
      const m = runBacktest(candles, cfg).metrics;
      const metricRaw = m[objective];
      const metric = isFinite(metricRaw) ? metricRaw : 0;
      const cell: OptimizeCell = {
        x,
        y,
        metric: round(metric, 4),
        returnPct: round(m.totalReturnPct, 2),
        sharpe: round(m.sharpe, 2),
        maxDdPct: round(m.maxDrawdownPct, 2),
        trades: m.trades,
      };
      cells.push(cell);
      if (!best || cell.metric > best.metric) best = cell;
    }
  }

  const baseline = score(base, candles, objective);

  return {
    objective,
    xAxis,
    yAxis,
    cells,
    best: best!,
    baseline: round(baseline, 4),
  };
}

function round(x: number, d = 2): number {
  const p = Math.pow(10, d);
  return Math.round(x * p) / p;
}
