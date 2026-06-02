import type { EquityPoint, Metrics, MonthlyReturn, Trade } from "./types";

// ─────────────────────────────────────────────────────────────────────────
// Performance / risk analytics computed from the equity curve and trade log.
// ─────────────────────────────────────────────────────────────────────────

export function computeMetrics(
  equity: EquityPoint[],
  trades: Trade[],
  startEquity: number,
  barsPerYear: number,
  barsInTest: number,
  barsInMarket: number,
  benchmarkReturnPct: number
): Metrics {
  const finalEquity = equity.length ? equity[equity.length - 1].equity : startEquity;
  const totalReturnPct = (finalEquity / startEquity - 1) * 100;

  const years = barsInTest / barsPerYear || 1 / barsPerYear;
  const cagrPct = (Math.pow(Math.max(finalEquity, 1) / startEquity, 1 / years) - 1) * 100;

  // Per-bar returns of the equity curve
  const rets: number[] = [];
  for (let i = 1; i < equity.length; i++) rets.push(equity[i].equity / equity[i - 1].equity - 1);
  const mean = avg(rets);
  const sd = stdev(rets, mean);
  const downside = stdev(rets.filter((r) => r < 0), 0);
  const annualize = Math.sqrt(barsPerYear);
  const sharpe = sd > 0 ? (mean / sd) * annualize : 0;
  const sortino = downside > 0 ? (mean / downside) * annualize : 0;
  const volatilityPct = sd * annualize * 100;

  const maxDrawdownPct = Math.min(0, ...equity.map((e) => e.drawdown));

  // Ulcer index — RMS of drawdowns; recovery factor; time in drawdown
  const ddSq = equity.map((e) => e.drawdown * e.drawdown);
  const ulcerIndex = equity.length ? Math.sqrt(sum(ddSq) / equity.length) : 0;
  const timeInDrawdownPct = equity.length
    ? (equity.filter((e) => e.drawdown < -0.01).length / equity.length) * 100
    : 0;
  const recoveryFactor = maxDrawdownPct < 0 ? totalReturnPct / Math.abs(maxDrawdownPct) : 0;

  // Omega ratio (threshold 0) & tail ratio from per-bar returns
  const gains = sum(rets.filter((r) => r > 0));
  const lossesAbs = Math.abs(sum(rets.filter((r) => r < 0)));
  const omega = lossesAbs > 0 ? gains / lossesAbs : gains > 0 ? Infinity : 0;
  const sorted = [...rets].sort((a, b) => a - b);
  const p95 = percentile(sorted, 0.95);
  const p5 = percentile(sorted, 0.05);
  const tailRatio = p5 !== 0 ? Math.abs(p95 / p5) : 0;

  const winsArr = trades.filter((t) => t.pnl > 0);
  const lossArr = trades.filter((t) => t.pnl <= 0);
  const grossWin = sum(winsArr.map((t) => t.pnl));
  const grossLoss = Math.abs(sum(lossArr.map((t) => t.pnl)));
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : winsArr.length ? Infinity : 0;
  const winRatePct = trades.length ? (winsArr.length / trades.length) * 100 : 0;
  const avgWinPct = winsArr.length ? avg(winsArr.map((t) => t.pnlPct)) : 0;
  const avgLossPct = lossArr.length ? avg(lossArr.map((t) => t.pnlPct)) : 0;
  const expectancy =
    trades.length > 0 ? (winRatePct / 100) * avgWinPct + (1 - winRatePct / 100) * avgLossPct : 0;
  const avgBars = trades.length ? avg(trades.map((t) => t.bars)) : 0;
  const exposurePct = barsInTest ? (barsInMarket / barsInTest) * 100 : 0;
  const calmar = maxDrawdownPct < 0 ? cagrPct / Math.abs(maxDrawdownPct) : 0;

  const payoffRatio = avgLossPct !== 0 ? Math.abs(avgWinPct / avgLossPct) : 0;
  const w = winRatePct / 100;
  const kellyPct = payoffRatio > 0 ? Math.max(0, w - (1 - w) / payoffRatio) * 100 : 0;

  const pcts = trades.map((t) => t.pnlPct);
  const { maxWin, maxLoss } = streaks(trades);
  const avgMaePct = trades.length ? avg(trades.map((t) => t.maePct)) : 0;
  const avgMfePct = trades.length ? avg(trades.map((t) => t.mfePct)) : 0;

  return {
    totalReturnPct,
    cagrPct,
    sharpe,
    sortino,
    maxDrawdownPct,
    winRatePct,
    profitFactor,
    expectancy,
    trades: trades.length,
    avgWinPct,
    avgLossPct,
    avgBars,
    exposurePct,
    finalEquity,
    bestTradePct: pcts.length ? Math.max(...pcts) : 0,
    worstTradePct: pcts.length ? Math.min(...pcts) : 0,
    volatilityPct,
    calmar,
    omega,
    ulcerIndex,
    recoveryFactor,
    tailRatio,
    timeInDrawdownPct,
    maxWinStreak: maxWin,
    maxLossStreak: maxLoss,
    payoffRatio,
    kellyPct,
    avgMaePct,
    avgMfePct,
    benchmarkReturnPct,
    alphaPct: totalReturnPct - benchmarkReturnPct,
  };
}

// Calendar monthly returns from the equity curve.
export function monthlyReturns(equity: EquityPoint[]): MonthlyReturn[] {
  if (equity.length < 2) return [];
  const buckets = new Map<string, { year: number; month: number; first: number; last: number }>();
  for (const pt of equity) {
    const d = new Date(pt.time * 1000);
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    const b = buckets.get(key);
    if (!b) buckets.set(key, { year: d.getUTCFullYear(), month: d.getUTCMonth(), first: pt.equity, last: pt.equity });
    else b.last = pt.equity;
  }
  return [...buckets.values()].map((b) => ({
    year: b.year,
    month: b.month,
    returnPct: (b.last / b.first - 1) * 100,
  }));
}

function streaks(trades: Trade[]): { maxWin: number; maxLoss: number } {
  let maxWin = 0;
  let maxLoss = 0;
  let curWin = 0;
  let curLoss = 0;
  for (const t of trades) {
    if (t.pnl > 0) {
      curWin++;
      curLoss = 0;
      maxWin = Math.max(maxWin, curWin);
    } else {
      curLoss++;
      curWin = 0;
      maxLoss = Math.max(maxLoss, curLoss);
    }
  }
  return { maxWin, maxLoss };
}

function percentile(sortedAsc: number[], p: number): number {
  if (!sortedAsc.length) return 0;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.floor(p * (sortedAsc.length - 1))));
  return sortedAsc[idx];
}
function sum(a: number[]): number {
  return a.reduce((x, y) => x + y, 0);
}
function avg(a: number[]): number {
  return a.length ? sum(a) / a.length : 0;
}
function stdev(a: number[], mean: number): number {
  if (a.length < 2) return 0;
  const m = mean || avg(a);
  return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / (a.length - 1));
}
