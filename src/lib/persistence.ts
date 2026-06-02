import type { BacktestResult, SavedStrategy, StrategyConfig } from "./types";

// ─────────────────────────────────────────────────────────────────────────
// Local persistence (browser localStorage) + CSV / JSON export helpers.
// ─────────────────────────────────────────────────────────────────────────

const KEY = "edgebuild.savedStrategies.v1";

export function loadSaved(): SavedStrategy[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as SavedStrategy[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function persist(list: SavedStrategy[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full / unavailable */
  }
}

export function saveStrategy(
  config: StrategyConfig,
  returnPct: number,
  sharpe: number
): SavedStrategy[] {
  const list = loadSaved();
  const entry: SavedStrategy = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: config.name,
    savedAt: Date.now(),
    config: JSON.parse(JSON.stringify(config)),
    returnPct,
    sharpe,
  };
  const next = [entry, ...list].slice(0, 30);
  persist(next);
  return next;
}

export function deleteStrategy(id: string): SavedStrategy[] {
  const next = loadSaved().filter((s) => s.id !== id);
  persist(next);
  return next;
}

// ── exports ───────────────────────────────────────────────────────────────

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportTradesCsv(result: BacktestResult) {
  const head = [
    "id", "side", "entry_time", "exit_time", "entry_price", "exit_price",
    "qty", "pnl", "pnl_pct", "bars", "reason", "mae_pct", "mfe_pct", "equity_after",
  ].join(",");
  const rows = result.trades.map((t) =>
    [
      t.id, t.side,
      new Date(t.entryTime * 1000).toISOString(),
      new Date(t.exitTime * 1000).toISOString(),
      t.entryPrice, t.exitPrice, t.qty, t.pnl, t.pnlPct, t.bars, t.reason, t.maePct, t.mfePct, t.equityAfter,
    ].join(",")
  );
  const base = `${result.config.symbol}_${result.config.kind}`;
  download(`${base}_trades.csv`, [head, ...rows].join("\n"), "text/csv");
}

export function exportResultJson(result: BacktestResult) {
  const payload = {
    config: result.config,
    metrics: result.metrics,
    trades: result.trades,
    generatedAt: new Date().toISOString(),
  };
  const base = `${result.config.symbol}_${result.config.kind}`;
  download(`${base}_result.json`, JSON.stringify(payload, null, 2), "application/json");
}
