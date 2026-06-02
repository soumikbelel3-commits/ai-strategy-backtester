# EdgeBuild — Playground (clone)

A fully working clone of the [EdgeBuild](https://edgebuild.com/playground) AI strategy
backtest playground, rebuilt from scratch with a **Cursor-like dark IDE UI** — plus an
added **manual / traditional backtest builder** alongside the AI copilot.

Everything runs **100% in the browser, offline, with no API keys**. The backtest engine,
indicators, market data and the "AI" strategy compiler are all real and deterministic.

---

## ✨ What's inside

### 1. AI Copilot (the clone)
Describe a strategy in plain English and the copilot compiles it into a complete, runnable
strategy spec, streams its reasoning, then backtests it automatically.

> _"Give me a BTC trend strategy that works in bear markets"_
> _"Mean reversion on ETH using RSI, tight stop loss"_

It parses the prompt for **market, timeframe, direction, edge type, regime and risk cues**
and emits a hypothesis + rationale + parameters. (A rule-based compiler stands in for the
LLM so it works with zero setup — swap in a real model in `src/lib/ai.ts`.)

### 2. Manual Builder (the added traditional backtest)
A classic, transparent strategy bench — pick a template and hand-tune everything:

| Family | Strategies |
| --- | --- |
| Trend | SMA Crossover, EMA Crossover |
| Momentum | MACD Signal |
| Mean Reversion | RSI Mean Reversion, Bollinger Reversion |
| Breakout | Channel Breakout, Donchian Trend |

Configure indicator periods, direction (long/short/both), position sizing, leverage,
stop-loss, take-profit and trading costs (fees + slippage) with live sliders.

### 3. A real backtest engine
- **Deterministic synthetic market data** — seeded regime-switching GBM with stochastic
  vol and fat-tailed jumps, per symbol/timeframe (`src/lib/data.ts`).
- **Indicators** — SMA, EMA, RSI, MACD, Bollinger Bands, ATR, Donchian (`src/lib/indicators.ts`).
- **Event-driven simulator** — signals act on the *next* bar's open (no look-ahead),
  intrabar stop/target fills, fees + slippage on both sides, leverage & % sizing
  (`src/lib/engine.ts`).
- **30+ analytics** — Total Return, CAGR, Sharpe, Sortino, Calmar, Max Drawdown, Win Rate,
  Profit Factor, Expectancy, Volatility, exposure, avg win/loss and more (`src/lib/metrics.ts`).

### 4. Cursor-like UI
- Icon rail + collapsible sidebars, center "workbench" with **Chart / Code / Config** tabs.
- TradingView **lightweight-charts** candles with indicator overlays + trade markers.
- Equity-curve & drawdown area charts, sortable trade log.
- **⌘K command palette**, keyboard shortcuts (`⌘K`, `⌘↵` to run), status bar, dotted grid.

---

## 🚀 Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production bundle to dist/
npm run preview  # preview the production build
```

## ⌨️ Shortcuts

| Key | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | Open command palette |
| `⌘↵` / `Ctrl+Enter` | Run backtest |
| `↵` in prompt box | Generate strategy (AI mode) |

---

## 🗂 Structure

```
src/
  lib/
    types.ts        domain types
    data.ts         seeded synthetic OHLC + symbol universe
    indicators.ts   SMA/EMA/RSI/MACD/Bollinger/ATR/Donchian
    strategies.ts   signal generation + chart overlays
    engine.ts       event-driven backtest simulator
    metrics.ts      performance / risk analytics
    ai.ts           natural-language → strategy compiler
    codegen.ts      strategy → Python pseudo-code (Code tab)
    defaults.ts     default config + risk
    format.ts       formatting helpers
  store/useStore.ts zustand app state
  components/        TopBar, IconRail, SidebarAI, SidebarManual,
                     ChartPanel, PerfChart, CodePanel, ConfigPanel,
                     ResultsPanel, StatusBar, CommandPalette, ui
```

## ⚙️ Stack
React 18 · TypeScript · Vite · Tailwind CSS · Zustand · lightweight-charts · lucide-react

---

> **Disclaimer:** This is an educational UI/engineering demo built on synthetic data.
> It is not affiliated with EdgeBuild and is **not financial advice**.
