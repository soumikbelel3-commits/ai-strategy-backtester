import type {
  Candle,
  StrategyConfig,
  StrategyParams,
  WalkForwardResult,
  WalkWindow,
} from "./types";
import { runBacktest, START_EQUITY } from "./engine";
import { paramDomain } from "./optimize";
import { tfMeta } from "./data";

// ─────────────────────────────────────────────────────────────────────────
// Walk-forward analysis.
//
// The data is split into rolling windows. In each window the chosen parameter
// is optimized on the in-sample (IS) slice, then that single best value is
// evaluated on the *unseen* out-of-sample (OOS) slice. Chaining the OOS slices
// yields an honest, overfitting-resistant equity curve and a walk-forward
// efficiency ratio (OOS performance relative to IS).
// ─────────────────────────────────────────────────────────────────────────

function domainValues(param: keyof StrategyParams): number[] {
  const d = paramDomain(param);
  const out: number[] = [];
  for (let v = d.from; v <= d.to + 1e-9; v += d.step) out.push(round(v));
  return out;
}

export function runWalkForward(
  candles: Candle[],
  base: StrategyConfig,
  param: keyof StrategyParams,
  nWindows: number
): WalkForwardResult {
  const N = candles.length;
  const values = domainValues(param);
  const label = paramDomain(param).label;

  // window geometry: fixed IS length, OOS slides by oosLen (rolling)
  const oosLen = Math.max(24, Math.floor((N * 0.6) / nWindows));
  const isLen = Math.max(60, oosLen * 2);

  const windows: WalkWindow[] = [];
  const oosEquity: { time: number; equity: number }[] = [];
  let runningEquity = START_EQUITY;

  for (let k = 0; k < nWindows; k++) {
    const isStart = k * oosLen;
    const isEnd = isStart + isLen;
    const oosStart = isEnd;
    const oosEnd = Math.min(oosStart + oosLen, N);
    if (oosStart >= N || oosEnd - oosStart < 12) break;

    const isSlice = candles.slice(isStart, isEnd);
    const oosSlice = candles.slice(oosStart, oosEnd);

    // optimize param on IS by Sharpe (fallback to return when flat)
    let bestVal = values[0];
    let bestScore = -Infinity;
    let bestIsReturn = 0;
    for (const v of values) {
      const cfg = { ...base, params: { ...base.params, [param]: v } as StrategyParams };
      const m = runBacktest(isSlice, cfg).metrics;
      const sc = isFinite(m.sharpe) && m.sharpe !== 0 ? m.sharpe : m.totalReturnPct / 100;
      if (sc > bestScore) {
        bestScore = sc;
        bestVal = v;
        bestIsReturn = m.totalReturnPct;
      }
    }

    // evaluate best on OOS
    const oosCfg = { ...base, params: { ...base.params, [param]: bestVal } as StrategyParams };
    const oosRes = runBacktest(oosSlice, oosCfg);
    const oosReturn = oosRes.metrics.totalReturnPct;

    // stitch OOS equity onto the running curve
    const scale = runningEquity / START_EQUITY;
    for (const pt of oosRes.equity) {
      oosEquity.push({ time: pt.time, equity: round(pt.equity * scale) });
    }
    runningEquity = oosEquity.length ? oosEquity[oosEquity.length - 1].equity : runningEquity;

    windows.push({
      index: k + 1,
      isStart,
      isEnd,
      oosStart,
      oosEnd,
      bestParam: bestVal,
      isReturnPct: round(bestIsReturn, 2),
      oosReturnPct: round(oosReturn, 2),
      oosSharpe: round(oosRes.metrics.sharpe, 2),
    });
  }

  // aggregate OOS metrics from the stitched curve
  const oosReturnPct = round((runningEquity / START_EQUITY - 1) * 100, 2);
  const barsPerYear = tfMeta(base.timeframe).barsPerYear;
  const { sharpe, maxDd } = curveStats(oosEquity, barsPerYear);

  const effs = windows
    .filter((w) => Math.abs(w.isReturnPct) > 0.5)
    .map((w) => w.oosReturnPct / w.isReturnPct);
  const efficiency = effs.length ? round(median(effs), 2) : 0;

  return {
    param,
    label,
    windows,
    oosEquity,
    efficiency,
    oosReturnPct,
    oosSharpe: round(sharpe, 2),
    oosMaxDdPct: round(maxDd, 2),
  };
}

function curveStats(curve: { equity: number }[], barsPerYear: number) {
  if (curve.length < 2) return { sharpe: 0, maxDd: 0 };
  const rets: number[] = [];
  for (let i = 1; i < curve.length; i++) rets.push(curve[i].equity / curve[i - 1].equity - 1);
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, rets.length - 1));
  const sharpe = sd > 0 ? (mean / sd) * Math.sqrt(barsPerYear) : 0;
  let peak = curve[0].equity;
  let maxDd = 0;
  for (const c of curve) {
    peak = Math.max(peak, c.equity);
    maxDd = Math.min(maxDd, ((c.equity - peak) / peak) * 100);
  }
  return { sharpe, maxDd };
}

function median(a: number[]): number {
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function round(x: number, d = 2): number {
  const p = Math.pow(10, d);
  return Math.round(x * p) / p;
}
