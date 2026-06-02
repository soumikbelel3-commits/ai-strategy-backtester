import { create } from "zustand";
import type {
  BacktestResult,
  BuilderMode,
  CenterTab,
  MonteCarloResult,
  ObjectiveKey,
  OptimizeResult,
  ResultTab,
  SavedStrategy,
  StrategyConfig,
  StrategyKind,
  StrategyParams,
  Timeframe,
  WalkForwardResult,
} from "../lib/types";
import { defaultConfig, configForKind } from "../lib/defaults";
import { generateCandles } from "../lib/data";
import { runBacktest } from "../lib/engine";
import { compilePrompt } from "../lib/ai";
import { optimizableParams, paramDomain, runOptimization } from "../lib/optimize";
import { runWalkForward } from "../lib/walkforward";
import { runMonteCarlo } from "../lib/montecarlo";
import { loadSaved, saveStrategy, deleteStrategy } from "../lib/persistence";
import { getInitialTheme, applyTheme, type Theme } from "../lib/theme";

interface AiState {
  prompt: string;
  thinking: boolean;
  steps: string[];
  hypothesis: string;
  rationale: string;
}

interface OptimizeState {
  xParam: keyof StrategyParams;
  yParam: keyof StrategyParams | "none";
  objective: ObjectiveKey;
  result: OptimizeResult | null;
  running: boolean;
}
interface WalkState {
  param: keyof StrategyParams;
  windows: number;
  result: WalkForwardResult | null;
  running: boolean;
}
interface MonteState {
  sims: number;
  result: MonteCarloResult | null;
  running: boolean;
}

interface AppState {
  mode: BuilderMode;
  centerTab: CenterTab;
  resultTab: ResultTab;
  config: StrategyConfig;
  result: BacktestResult | null;
  running: boolean;
  paletteOpen: boolean;
  ai: AiState;
  lastRunAt: number | null;
  optimize: OptimizeState;
  walk: WalkState;
  monte: MonteState;
  saved: SavedStrategy[];
  theme: Theme;

  toggleTheme: () => void;
  setMode: (m: BuilderMode) => void;
  setCenterTab: (t: CenterTab) => void;
  setResultTab: (t: ResultTab) => void;
  setConfig: (patch: Partial<StrategyConfig>) => void;
  setParam: (key: keyof StrategyConfig["params"], value: number) => void;
  setRisk: (key: keyof StrategyConfig["risk"], value: number | string) => void;
  setKind: (kind: StrategyKind) => void;
  setSymbol: (symbol: string) => void;
  setTimeframe: (tf: Timeframe) => void;
  setPrompt: (p: string) => void;
  runAi: (prompt?: string) => Promise<void>;
  run: () => void;

  setOptimize: (patch: Partial<OptimizeState>) => void;
  runOptimize: () => void;
  applyBest: () => void;
  setWalk: (patch: Partial<WalkState>) => void;
  runWalk: () => void;
  setMonte: (patch: Partial<MonteState>) => void;
  runMonte: () => void;

  saveCurrent: () => void;
  removeSaved: (id: string) => void;
  loadConfig: (cfg: StrategyConfig) => void;

  togglePalette: (open?: boolean) => void;
}

function backtest(cfg: StrategyConfig): BacktestResult {
  return runBacktest(generateCandles(cfg.symbol, cfg.timeframe), cfg);
}

export const useStore = create<AppState>((set, get) => ({
  mode: "ai",
  centerTab: "chart",
  resultTab: "overview",
  config: defaultConfig(),
  result: null,
  running: false,
  paletteOpen: false,
  lastRunAt: null,
  ai: { prompt: "", thinking: false, steps: [], hypothesis: "", rationale: "" },
  optimize: { xParam: "fast", yParam: "slow", objective: "sharpe", result: null, running: false },
  walk: { param: "fast", windows: 5, result: null, running: false },
  monte: { sims: 1000, result: null, running: false },
  saved: typeof window !== "undefined" ? loadSaved() : [],
  theme: getInitialTheme(),

  toggleTheme: () =>
    set((s) => {
      const theme: Theme = s.theme === "dark" ? "light" : "dark";
      applyTheme(theme);
      return { theme };
    }),

  setMode: (m) => set({ mode: m }),
  setCenterTab: (t) => set({ centerTab: t }),
  setResultTab: (t) => set({ resultTab: t }),

  setConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),
  setParam: (key, value) => set((s) => ({ config: { ...s.config, params: { ...s.config.params, [key]: value } } })),
  setRisk: (key, value) => set((s) => ({ config: { ...s.config, risk: { ...s.config.risk, [key]: value } } })),

  setKind: (kind) =>
    set((s) => {
      const cfg = configForKind(s.config, kind);
      const opts = optimizableParams(kind);
      return {
        config: cfg,
        optimize: {
          ...s.optimize,
          xParam: opts[0]?.param ?? "fast",
          yParam: opts[1]?.param ?? "none",
          result: null,
        },
        walk: { ...s.walk, param: opts[0]?.param ?? "fast", result: null },
      };
    }),
  setSymbol: (symbol) => set((s) => ({ config: { ...s.config, symbol } })),
  setTimeframe: (tf) => set((s) => ({ config: { ...s.config, timeframe: tf } })),

  setPrompt: (p) => set((s) => ({ ai: { ...s.ai, prompt: p } })),

  runAi: async (prompt) => {
    const p = (prompt ?? get().ai.prompt).trim();
    if (!p) return;
    set((s) => ({ ai: { ...s.ai, prompt: p, thinking: true, steps: [] } }));
    const intent = compilePrompt(p);
    for (let i = 0; i < intent.steps.length; i++) {
      await delay(170);
      set((s) => ({ ai: { ...s.ai, steps: intent.steps.slice(0, i + 1) } }));
    }
    await delay(150);
    set((s) => ({
      config: intent.config,
      ai: { ...s.ai, thinking: false, hypothesis: intent.hypothesis, rationale: intent.rationale },
    }));
    get().run();
  },

  run: () => {
    set({ running: true });
    const cfg = get().config;
    requestAnimationFrame(() => {
      const result = backtest(cfg);
      // invalidate research results tied to the old config
      set((s) => ({
        result,
        running: false,
        lastRunAt: Date.now(),
        optimize: { ...s.optimize, result: null },
        walk: { ...s.walk, result: null },
        monte: { ...s.monte, result: null },
      }));
    });
  },

  setOptimize: (patch) => set((s) => ({ optimize: { ...s.optimize, ...patch } })),
  runOptimize: () => {
    set((s) => ({ optimize: { ...s.optimize, running: true } }));
    const { config, optimize } = get();
    requestAnimationFrame(() => {
      const candles = generateCandles(config.symbol, config.timeframe);
      const xAxis = { ...paramDomain(optimize.xParam), param: optimize.xParam };
      const yAxis = optimize.yParam !== "none" ? { ...paramDomain(optimize.yParam), param: optimize.yParam } : undefined;
      const result = runOptimization(candles, config, xAxis, optimize.objective, yAxis as any);
      set((s) => ({ optimize: { ...s.optimize, result, running: false } }));
    });
  },
  applyBest: () => {
    const { optimize, config } = get();
    if (!optimize.result) return;
    const best = optimize.result.best;
    const params = { ...config.params, [optimize.xParam]: best.x } as StrategyParams;
    if (optimize.yParam !== "none" && best.y !== undefined) params[optimize.yParam] = best.y;
    set((s) => ({ config: { ...s.config, params } }));
    get().run();
  },

  setWalk: (patch) => set((s) => ({ walk: { ...s.walk, ...patch } })),
  runWalk: () => {
    set((s) => ({ walk: { ...s.walk, running: true } }));
    const { config, walk } = get();
    requestAnimationFrame(() => {
      const candles = generateCandles(config.symbol, config.timeframe);
      const result = runWalkForward(candles, config, walk.param, walk.windows);
      set((s) => ({ walk: { ...s.walk, result, running: false } }));
    });
  },

  setMonte: (patch) => set((s) => ({ monte: { ...s.monte, ...patch } })),
  runMonte: () => {
    const res = get().result;
    if (!res) return;
    set((s) => ({ monte: { ...s.monte, running: true } }));
    requestAnimationFrame(() => {
      const result = runMonteCarlo(res.trades, res.startEquity, get().monte.sims);
      set((s) => ({ monte: { ...s.monte, result, running: false } }));
    });
  },

  saveCurrent: () => {
    const { config, result } = get();
    const next = saveStrategy(config, result?.metrics.totalReturnPct ?? 0, result?.metrics.sharpe ?? 0);
    set({ saved: next });
  },
  removeSaved: (id) => set({ saved: deleteStrategy(id) }),
  loadConfig: (cfg) => {
    set({ config: JSON.parse(JSON.stringify(cfg)) });
    get().run();
  },

  togglePalette: (open) => set((s) => ({ paletteOpen: open === undefined ? !s.paletteOpen : open })),
}));

function delay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}
