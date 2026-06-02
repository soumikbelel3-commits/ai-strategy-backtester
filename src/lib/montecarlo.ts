import type { MonteCarloResult, Trade } from "./types";

// ─────────────────────────────────────────────────────────────────────────
// Monte Carlo simulation (trade bootstrap).
//
// We take the realised per-trade returns and resample them *with replacement*
// thousands of times, compounding each resampled sequence into a fresh equity
// path. This breaks the specific ordering of the historical backtest and shows
// the distribution of outcomes the edge could plausibly produce — final return,
// max drawdown, probability of profit and risk of ruin. Seeded for repeatability.
// ─────────────────────────────────────────────────────────────────────────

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

export function runMonteCarlo(
  trades: Trade[],
  startEquity: number,
  sims = 1000,
  ruinDrawdownPct = 50
): MonteCarloResult | null {
  // per-trade return on total equity at the time of the trade
  const rets: number[] = [];
  for (const t of trades) {
    const before = t.equityAfter - t.pnl;
    if (before > 0) rets.push(t.pnl / before);
  }
  if (rets.length < 5) return null;

  const rand = mulberry32(0xed6e);
  const n = rets.length;
  const finalReturns: number[] = new Array(sims);
  const maxDrawdowns: number[] = new Array(sims);

  const sampleEvery = Math.max(1, Math.floor(n / 90));
  const keepPaths = Math.min(50, sims);
  const paths: number[][] = [];

  let ruinCount = 0;
  let profitCount = 0;

  for (let s = 0; s < sims; s++) {
    let eq = startEquity;
    let peak = startEquity;
    let maxDd = 0;
    const keep = s < keepPaths;
    const path: number[] = keep ? [1] : [];

    for (let i = 0; i < n; i++) {
      const r = rets[(rand() * n) | 0];
      eq *= 1 + r;
      if (eq < 0) eq = 0;
      peak = Math.max(peak, eq);
      const dd = ((eq - peak) / peak) * 100;
      if (dd < maxDd) maxDd = dd;
      if (keep && i % sampleEvery === 0) path.push(eq / startEquity);
    }
    if (keep) {
      path.push(eq / startEquity);
      paths.push(path);
    }

    const finalRet = (eq / startEquity - 1) * 100;
    finalReturns[s] = finalRet;
    maxDrawdowns[s] = maxDd;
    if (maxDd <= -ruinDrawdownPct) ruinCount++;
    if (finalRet > 0) profitCount++;
  }

  const fr = [...finalReturns].sort((a, b) => a - b);
  const dd = [...maxDrawdowns].sort((a, b) => a - b);

  return {
    sims,
    paths,
    finalReturns,
    maxDrawdowns,
    p5Return: round(pct(fr, 0.05)),
    p50Return: round(pct(fr, 0.5)),
    p95Return: round(pct(fr, 0.95)),
    p5MaxDd: round(pct(dd, 0.05)), // worst tail (most negative)
    p50MaxDd: round(pct(dd, 0.5)),
    p95MaxDd: round(pct(dd, 0.95)), // mildest
    riskOfRuinPct: round((ruinCount / sims) * 100),
    probProfitPct: round((profitCount / sims) * 100),
  };
}

function pct(sortedAsc: number[], p: number): number {
  if (!sortedAsc.length) return 0;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.round(p * (sortedAsc.length - 1))));
  return sortedAsc[idx];
}
function round(x: number, d = 2): number {
  const p = Math.pow(10, d);
  return Math.round(x * p) / p;
}
