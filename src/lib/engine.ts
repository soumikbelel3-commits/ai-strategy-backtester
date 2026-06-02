import type {
  BacktestResult,
  Candle,
  ChartMarker,
  EquityPoint,
  StrategyConfig,
  Trade,
} from "./types";
import { tfMeta } from "./data";
import { generateSignals } from "./strategies";
import { atr } from "./indicators";
import { computeMetrics, monthlyReturns } from "./metrics";

// ─────────────────────────────────────────────────────────────────────────
// Event-driven backtest engine.
//
// Signals are computed on bar i and acted on at bar i+1's open (no look-ahead).
// Position sizing supports three models: fixed-fractional, volatility targeting
// (risk a % of equity per ATR-based stop distance) and fractional Kelly (sized
// from the running win-rate / payoff estimate). Exits include strategy signal,
// hard stop / target, ATR trailing stop and a max-bars time stop. Round-trip
// fees and slippage are charged on entry and exit. A buy & hold benchmark is
// tracked alongside for relative performance.
// ─────────────────────────────────────────────────────────────────────────

export const START_EQUITY = 10_000;

export function runBacktest(candles: Candle[], cfg: StrategyConfig): BacktestResult {
  const signals = generateSignals(candles, cfg);
  const tf = tfMeta(cfg.timeframe);
  const { risk } = cfg;
  const atrSeries = atr(candles, Math.max(2, cfg.params.atrPeriod));

  const trades: Trade[] = [];
  const equity: EquityPoint[] = [];
  const markers: ChartMarker[] = [];

  let equityNow = START_EQUITY;
  let peak = START_EQUITY;
  let barsInMarket = 0;

  // benchmark (buy & hold) — anchored at first simulated bar
  const benchStartPrice = candles[1]?.close ?? candles[0].close;

  // open position state
  let inPos = false;
  let posSide: "long" | "short" = "long";
  let entryPrice = 0;
  let qty = 0;
  let deployed = 0; // equity committed (notional / leverage)
  let entryTime = 0;
  let entryBar = 0;
  let stopPrice = 0;
  let targetPrice = 0;
  let trailPrice = 0;
  let bestPx = 0;
  let worstPx = 0;
  let maePct = 0;
  let mfePct = 0;
  let tradeId = 0;

  const feeRate = risk.feeBps / 10_000;
  const slipRate = risk.slippageBps / 10_000;

  // running stats for Kelly sizing
  let wins = 0;
  let grossWin = 0;
  let grossLossAbs = 0;

  const updateExcursion = (px: number) => {
    const unreal = posSide === "long" ? (px - entryPrice) * qty : (entryPrice - px) * qty;
    const pct = deployed > 0 ? (unreal / deployed) * 100 : 0;
    if (pct < maePct) maePct = pct;
    if (pct > mfePct) mfePct = pct;
    if (posSide === "long") {
      bestPx = Math.max(bestPx, px);
      worstPx = Math.min(worstPx, px);
    } else {
      bestPx = Math.min(bestPx, px);
      worstPx = Math.max(worstPx, px);
    }
  };

  const close = (i: number, price: number, reason: Trade["reason"]) => {
    const exitPrice = posSide === "long" ? price * (1 - slipRate) : price * (1 + slipRate);
    const gross = posSide === "long" ? (exitPrice - entryPrice) * qty : (entryPrice - exitPrice) * qty;
    const exitFee = exitPrice * qty * feeRate;
    const pnl = gross - exitFee;
    equityNow += pnl;
    const pnlPct = deployed > 0 ? (pnl / deployed) * 100 : 0;
    tradeId++;
    trades.push({
      id: tradeId,
      side: posSide,
      entryTime,
      exitTime: candles[i].time,
      entryPrice: r(entryPrice),
      exitPrice: r(exitPrice),
      qty: r(qty, 4),
      pnl: r(pnl),
      pnlPct: r(pnlPct, 2),
      bars: i - entryBar,
      reason,
      equityAfter: r(equityNow),
      maePct: r(maePct, 2),
      mfePct: r(mfePct, 2),
    });
    if (pnl > 0) {
      wins++;
      grossWin += pnl;
    } else {
      grossLossAbs += Math.abs(pnl);
    }
    markers.push({
      time: candles[i].time,
      position: posSide === "long" ? "aboveBar" : "belowBar",
      color: pnl >= 0 ? "#1fd17a" : "#ff5a6a",
      shape: posSide === "long" ? "arrowDown" : "arrowUp",
      text: `${reasonTag(reason)} ${pnl >= 0 ? "+" : ""}${pnlPct.toFixed(1)}%`,
    });
    inPos = false;
    qty = 0;
  };

  const sizeDeployed = (): number => {
    if (risk.sizingModel === "kelly" && trades.length >= 8) {
      const w = wins / trades.length;
      const avgWin = wins ? grossWin / wins : 0;
      const losers = trades.length - wins;
      const avgLoss = losers ? grossLossAbs / losers : 0;
      const b = avgLoss > 0 ? avgWin / avgLoss : 1;
      let f = b > 0 ? w - (1 - w) / b : 0;
      f = Math.max(0, Math.min(1, f)) * risk.kellyFraction;
      return equityNow * Math.max(0.02, f);
    }
    if (risk.sizingModel === "volTarget") {
      // risk a fixed % of equity over the stop distance
      const riskDollars = equityNow * (risk.riskPerTradePct / 100);
      return riskDollars; // converted to qty via stop distance in open()
    }
    return equityNow * (risk.positionPct / 100);
  };

  const open = (i: number, side: "long" | "short", price: number) => {
    const fill = side === "long" ? price * (1 + slipRate) : price * (1 - slipRate);
    const atrv = (atrSeries[i] as number) || (atrSeries[i - 1] as number) || fill * 0.02;

    if (risk.sizingModel === "volTarget") {
      const riskDollars = sizeDeployed();
      const stopDistPct = risk.stopLossPct > 0 ? risk.stopLossPct / 100 : (risk.atrTrailMult > 0 ? risk.atrTrailMult : 2) * (atrv / fill);
      const stopDist = Math.max(fill * stopDistPct, fill * 0.002);
      qty = riskDollars / stopDist;
      // cap notional at leverage × equity
      const maxNotional = equityNow * risk.leverage;
      if (qty * fill > maxNotional) qty = maxNotional / fill;
      deployed = (qty * fill) / risk.leverage;
    } else {
      deployed = sizeDeployed();
      const notional = deployed * risk.leverage;
      qty = notional / fill;
    }

    const entryFee = qty * fill * feeRate;
    equityNow -= entryFee;
    entryPrice = fill;
    posSide = side;
    entryTime = candles[i].time;
    entryBar = i;
    inPos = true;
    bestPx = fill;
    worstPx = fill;
    maePct = 0;
    mfePct = 0;
    stopPrice =
      risk.stopLossPct > 0
        ? side === "long"
          ? fill * (1 - risk.stopLossPct / 100)
          : fill * (1 + risk.stopLossPct / 100)
        : 0;
    targetPrice =
      risk.takeProfitPct > 0
        ? side === "long"
          ? fill * (1 + risk.takeProfitPct / 100)
          : fill * (1 - risk.takeProfitPct / 100)
        : 0;
    trailPrice = risk.atrTrailMult > 0 ? (side === "long" ? fill - risk.atrTrailMult * atrv : fill + risk.atrTrailMult * atrv) : 0;
    markers.push({
      time: candles[i].time,
      position: side === "long" ? "belowBar" : "aboveBar",
      color: side === "long" ? "#1fd17a" : "#ff5a6a",
      shape: side === "long" ? "arrowUp" : "arrowDown",
      text: `${side === "long" ? "Long" : "Short"} @ ${r(fill)}`,
    });
  };

  for (let i = 1; i < candles.length; i++) {
    const bar = candles[i];

    // 1) manage open position (intrabar): stop / target / trailing / time stop
    if (inPos) {
      barsInMarket++;
      updateExcursion(bar.low);
      updateExcursion(bar.high);
      const atrv = (atrSeries[i] as number) || 0;

      if (posSide === "long") {
        if (stopPrice && bar.low <= stopPrice) close(i, stopPrice, "stop");
        else if (targetPrice && bar.high >= targetPrice) close(i, targetPrice, "target");
        else if (trailPrice && bar.low <= trailPrice) close(i, trailPrice, "trail");
      } else {
        if (stopPrice && bar.high >= stopPrice) close(i, stopPrice, "stop");
        else if (targetPrice && bar.low <= targetPrice) close(i, targetPrice, "target");
        else if (trailPrice && bar.high >= trailPrice) close(i, trailPrice, "trail");
      }

      // advance the trailing stop in our favour
      if (inPos && risk.atrTrailMult > 0 && atrv > 0) {
        if (posSide === "long") trailPrice = Math.max(trailPrice, bar.close - risk.atrTrailMult * atrv);
        else trailPrice = Math.min(trailPrice || Infinity, bar.close + risk.atrTrailMult * atrv);
      }
      // time stop
      if (inPos && risk.maxBars > 0 && i - entryBar >= risk.maxBars) close(i, bar.close, "time");
    }

    // 2) act on the signal from the *previous* bar at this bar's open
    const desired = signals[i - 1];
    if (inPos) {
      const cur = posSide === "long" ? 1 : -1;
      if (desired !== cur) {
        close(i, bar.open, "signal");
        if (desired !== 0) open(i, desired > 0 ? "long" : "short", bar.open);
      }
    } else if (desired !== 0) {
      open(i, desired > 0 ? "long" : "short", bar.open);
    }

    // 3) mark-to-market equity for the curve
    let mtm = equityNow;
    if (inPos) {
      const unreal = posSide === "long" ? (bar.close - entryPrice) * qty : (entryPrice - bar.close) * qty;
      mtm = equityNow + unreal;
    }
    peak = Math.max(peak, mtm);
    equity.push({
      time: bar.time,
      equity: r(mtm),
      drawdown: r(((mtm - peak) / peak) * 100, 2),
      benchmark: r(START_EQUITY * (bar.close / benchStartPrice)),
    });
  }

  if (inPos) close(candles.length - 1, candles[candles.length - 1].close, "eod");

  const benchReturnPct = (candles[candles.length - 1].close / benchStartPrice - 1) * 100;
  const metrics = computeMetrics(
    equity,
    trades,
    START_EQUITY,
    tf.barsPerYear,
    candles.length,
    barsInMarket,
    benchReturnPct
  );

  return {
    config: cfg,
    candles,
    trades,
    equity,
    metrics,
    startEquity: START_EQUITY,
    markers,
    monthly: monthlyReturns(equity),
  };
}

function reasonTag(reason: Trade["reason"]): string {
  switch (reason) {
    case "stop": return "SL";
    case "target": return "TP";
    case "trail": return "Trail";
    case "time": return "Time";
    case "eod": return "Close";
    default: return "Exit";
  }
}

function r(x: number, d = 2): number {
  const p = Math.pow(10, d);
  return Math.round(x * p) / p;
}
