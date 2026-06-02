# CLAUDE.md

Guidance for Claude Code when working in this repo. Read this first — it should remove
the need to re-explore the codebase.

## What this is

A **from-scratch clone of the EdgeBuild playground** (https://edgebuild.com/playground) — an
AI trading-strategy backtester — rebuilt with a **Cursor-like dark IDE UI**, plus an added
**manual / traditional backtest builder**, and a **quant research suite** (optimizer,
walk-forward, Monte Carlo) on top of the AI copilot.

Everything runs **100% client-side, offline, with no API keys**. The market data, indicators,
backtest engine, research tools and the "AI" strategy compiler are all real and deterministic.
Not affiliated with EdgeBuild; synthetic data; educational demo, not financial advice.

### Pro feature set (added in the "advanced" upgrade)
- **11 strategies**: SMA/EMA cross, MACD, SuperTrend, ADX+DI, RSI, Stochastic, Bollinger,
  Keltner, channel breakout, Donchian.
- **3 position-sizing models**: fixed-fractional, volatility targeting (ATR), fractional Kelly.
- **Exits**: hard stop / target, **ATR trailing stop**, **max-bars time stop**.
- **Regime filter**: trade only *with* or *against* a long-SMA trend.
- **Advanced metrics**: Omega, Ulcer index, recovery factor, tail ratio, Calmar, CAR/MDD,
  time-in-drawdown, win/loss streaks, payoff, Kelly%, avg MAE/MFE + **buy&hold benchmark / alpha**.
- **Research tools** (center tabs): **Parameter Optimizer** (1-2D grid sweep + heatmap),
  **Walk-Forward** (rolling IS-optimize → OOS-test), **Monte Carlo** (trade bootstrap → fan
  chart, return/DD distributions, risk-of-ruin).
- **Analytics** (results tab): monthly-returns calendar heatmap, trade-return histogram, ratios.
- **Persistence/export**: save/load strategies (localStorage), export trades CSV / result JSON.

## Commands

```bash
npm install
npm run dev      # vite dev server → http://localhost:5173
npm run build    # tsc --noEmit && vite build  (this is the CI/quality gate)
npm run preview  # serve the production build
```

- **Always run `npm run build` before declaring work done** — it typechecks (`tsc --noEmit`)
  and bundles. There are no unit tests; the build + manual preview is the verification path.
- Node 24, npm 11. TypeScript `strict` is on but `noUnusedLocals`/`noUnusedParameters` are off.

## Stack

React 18 · TypeScript · Vite 5 · Tailwind CSS 3 · Zustand 5 · lightweight-charts 4 · lucide-react

## Architecture (data flow)

```
prompt / manual config
        ↓
  ai.ts (NL → StrategyConfig)        ← AI Copilot path
        or SidebarManual sliders      ← Manual/traditional path
        ↓
  useStore.run()  →  generateCandles(data.ts)  →  runBacktest(engine.ts)
        ↓                                              ↓
  store.result (BacktestResult)              generateSignals(strategies.ts)
        ↓                                    computeMetrics(metrics.ts)
  components render chart / code / metrics / equity / trades
```

All state lives in **one Zustand store** (`src/store/useStore.ts`). Components read slices
with `useStore(s => s.x)` and call store actions. There is no router and no backend.

## File map (where things live)

```
src/lib/
  types.ts        ALL domain types (Candle, StrategyConfig, RiskRules, Trade, Metrics,
                  BacktestResult, OptimizeResult, WalkForwardResult, MonteCarloResult, …)
  data.ts         SYMBOLS universe + seeded synthetic OHLC generator (mulberry32 PRNG)
  indicators.ts   sma, ema, rsi, macd, bollinger, atr, donchian, stochastic, supertrend,
                  keltner, adx(+DI) (warm-up = undefined)
  strategies.ts   STRATEGY_LIBRARY (11), generateSignals() (+1/-1/0, regime-gated), buildOverlays()
  engine.ts       runBacktest(): event-driven sim; sizing models, ATR-trail, time-stop,
                  MAE/MFE, buy&hold benchmark. START_EQUITY=10_000 (exported)
  metrics.ts      computeMetrics() (+Omega/Ulcer/recovery/tail/streaks/Kelly…) + monthlyReturns()
  optimize.ts     runOptimization() grid sweep; optimizableParams()/paramDomain()/OBJECTIVES
  walkforward.ts  runWalkForward(): rolling IS-optimize → OOS-test, stitched OOS equity
  montecarlo.ts   runMonteCarlo(): seeded trade bootstrap → paths + percentiles + risk-of-ruin
  persistence.ts  localStorage save/load + exportTradesCsv()/exportResultJson()
  ai.ts           compilePrompt(): rule-based NL→config + PROMPT_SUGGESTIONS
  codegen.ts      generateCode(): StrategyConfig → Python pseudo-code (Code tab only)
  defaults.ts     DEFAULT_PARAMS, DEFAULT_RISK, defaultConfig(), configForKind()
  format.ts       fmtPrice/fmtPct/fmtMoney/classNames helpers
src/store/useStore.ts   zustand store: mode, centerTab, resultTab, config, result, ai, saved,
                  optimize/walk/monte sub-state; run, runAi, runOptimize/applyBest, runWalk,
                  runMonte, saveCurrent/removeSaved/loadConfig, palette
src/components/
  TopBar          brand, symbol picker, timeframe, WorkspaceMenu (save/load/export), Run, ⌘K
  IconRail        left rail — switches mode: ai | manual | docs | marketplace | settings
  SidebarAI       AI Copilot: prompt box, reasoning trace, generated strategy
  SidebarManual   Traditional builder: strategy library + params + sizing/regime/exit/cost
  SidebarDocs     in-app guide: features, metrics glossary, shortcuts
  SidebarMarketplace  live-backtested leaderboard of preset strategies (lib/marketplace.ts) + Load
  SidebarSettings appearance (theme), default market, saved strategies, layout reset
  ResizableSidebar    drag-to-resize wrapper (both sidebars); collapse via App toolbar / ⌘B
  ChartPanel      lightweight-charts candles + overlays + trade markers
  PerfChart       reusable area chart (equity & drawdown) + optional overlay line (benchmark)
  OptimizePanel / Heatmap            parameter sweep + colored heatmap + ranked table
  WalkForwardPanel                   OOS equity + per-window table
  MonteCarloPanel / MonteFan         fan chart + distributions
  Histogram / MonthlyReturns         shared viz (distribution bars / calendar heatmap)
  CodePanel       syntax-highlighted generated code
  ConfigPanel     JSON config view
  ResultsPanel    Metrics / Analytics / Equity / Trades tabs
  StatusBar       bottom Cursor-style status bar
  CommandPalette  ⌘K palette (also runs research tools)
  ui.tsx          shared primitives: Slider, Segmented, Select, Card, Pill, IconButton, Kbd
App.tsx           layout shell; auto-collapses left sidebar on research tabs (focus mode);
                  global shortcuts (⌘K, ⌘↵); runs a backtest on mount
```

Center tabs: `chart | optimize | walkforward | montecarlo | code | config`.
Result tabs: `overview | analytics | equity | trades`.

## Conventions & important details

- **Theme (day / night):** Tailwind tokens (`bg.0–4`, `line`, `ink`/`ink-dim`/`ink-faint`,
  `accent`, `pos`/`neg`/`warn`) are defined as `rgb(var(--x) / <alpha-value>)` in
  `tailwind.config.js`. The actual values live as **CSS variables** under `html.dark` /
  `html.light` in `src/index.css` (space-separated RGB channels so opacity modifiers work).
  Toggle via the store `theme` + `toggleTheme()`; `src/lib/theme.ts` persists to localStorage
  and an inline script in `index.html` applies it pre-paint (no flash). **Always use the
  tokens, never raw hex**, so components theme automatically. Charts read theme-aware chrome
  from `chartChrome(theme)` in `theme.ts` and list `theme` in their effect deps (they
  re-create on switch). Code/Config syntax colors use `.syn-*` classes (also var-driven).
  ⚠ After editing `tailwind.config.js`, **restart the dev server** — Vite serves stale
  compiled CSS otherwise (the production build is always correct).
- **No look-ahead bias:** in `engine.ts`, the signal computed on bar `i` is acted on at bar
  `i+1`'s open. Preserve this when editing the engine.
- **Deterministic data:** `generateCandles(symbol, timeframe)` is seeded by a hash of those
  two strings, so backtests are reproducible. ~720 bars per series.
- **Indicators return aligned arrays** with `undefined` during warm-up — always null-check.
- **Adding a strategy:** add a `StrategyKind` in `types.ts`; any new params on
  `StrategyParams` (+ `DEFAULT_PARAMS`); an entry in `STRATEGY_LIBRARY` + a `case` in
  `generateSignals()` (and optionally `buildOverlays`) in `strategies.ts`; a code template
  in `codegen.ts`; keyword detection in `ai.ts`; param sliders in `SidebarManual.tsx`; and
  an entry in `KIND_PARAMS` in `optimize.ts` so the optimizer/walk-forward can sweep it.
- **Research tools are heavy but sync:** they run many `runBacktest`s inside a
  `requestAnimationFrame` (see store `runOptimize/runWalk/runMonte`). Optimizer combos are
  bounded by `paramDomain` step sizes; Monte Carlo is seeded (mulberry32) so it's repeatable.
- **`setRisk(key, value)` now accepts `number | string`** (sizingModel / trendFilter are
  string enums). Sizing math lives in `engine.ts` `sizeDeployed()` / `open()`.
- **Running a backtest on a slice** is supported — `runBacktest(candles.slice(a,b), cfg)` —
  which is how walk-forward and the optimizer evaluate windows/combos.
- **Adding a symbol:** append to `SYMBOLS` in `data.ts` (and an alias in `ai.ts` if useful).
- **The "AI" is rule-based** (`compilePrompt` in `ai.ts`) so it needs no key. To use a real
  LLM, replace the body of `compilePrompt` / `runAi` — keep the returned `StrategyConfig`
  shape and the streamed `steps` array so the UI still works.
- **Charts:** pinned to lightweight-charts **v4** API (`addCandlestickSeries`,
  `addLineSeries`, `series.setMarkers`). Do NOT upgrade to v5 without rewriting ChartPanel
  (v5 changed to `addSeries(CandlestickSeries, …)`).
- Preview launcher config is in `.claude/launch.json` (name `edgebuild`, port 5174).

## Common asks & where to start

- "Make the AI smarter / real LLM" → `src/lib/ai.ts`
- "New indicator/strategy" → `indicators.ts` + `strategies.ts` (+ types, defaults, codegen,
  ai, SidebarManual, optimize KIND_PARAMS)
- "Real market data instead of synthetic" → replace `generateCandles` in `data.ts`
  (keep the `Candle[]` return shape); everything downstream is data-source agnostic.
- "New metric" → `metrics.ts` (add to `Metrics` in `types.ts`) + render in `ResultsPanel.tsx`
- "New sizing model / exit rule" → `RiskRules` in `types.ts` + `engine.ts` + `SidebarManual.tsx`
- "New research tool" → new `lib/*.ts` pure fn + store sub-state/action + a center-tab panel
  + wire into `App.tsx` CENTER_TABS and `CommandPalette.tsx`
- "Restyle" → tokens in `tailwind.config.js` + `src/index.css`
- "Landing/marketing page" → not built yet; would be a new route/component (no router today).
