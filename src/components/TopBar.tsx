import { Command, Bookmark, Play, Loader2, ChevronDown, Activity, Save, Download, FileJson, Trash2, FolderOpen, Sun, Moon } from "lucide-react";
import { useStore } from "../store/useStore";
import { SYMBOLS, TIMEFRAMES, getSymbolMeta } from "../lib/data";
import type { Timeframe } from "../lib/types";
import { Segmented, Kbd } from "./ui";
import { classNames, fmtPct, fmtDate } from "../lib/format";
import { exportTradesCsv, exportResultJson } from "../lib/persistence";
import { useState, useRef, useEffect } from "react";

export default function TopBar() {
  const config = useStore((s) => s.config);
  const running = useStore((s) => s.running);
  const setSymbol = useStore((s) => s.setSymbol);
  const setTimeframe = useStore((s) => s.setTimeframe);
  const run = useStore((s) => s.run);
  const togglePalette = useStore((s) => s.togglePalette);

  return (
    <header className="h-12 shrink-0 flex items-center gap-3 px-3 border-b border-line bg-bg-1/80 backdrop-blur z-20">
      <div className="flex items-center gap-2 pr-2">
        <div className="h-7 w-7 rounded-lg bg-bg-2 border border-line flex items-center justify-center">
          <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
            <path d="M7 21 L13 13 L18 17 L25 8" stroke="#6e9fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="25" cy="8" r="2.6" fill="#6e9fff" />
          </svg>
        </div>
        <div className="leading-none">
          <div className="text-[13px] font-semibold tracking-tight">
            EdgeBuild <span className="text-ink-faint font-normal">/ Playground</span>
          </div>
        </div>
      </div>

      <div className="h-5 w-px bg-line" />

      <SymbolPicker symbol={config.symbol} onChange={setSymbol} />

      <Segmented<Timeframe>
        size="sm"
        value={config.timeframe}
        onChange={setTimeframe}
        options={TIMEFRAMES.map((t) => ({ value: t.id, label: t.label }))}
      />

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => togglePalette(true)}
          className="hidden md:flex items-center gap-2 h-8 pl-2.5 pr-2 rounded-lg bg-bg-2 border border-line text-ink-dim hover:text-ink hover:border-line-bright transition-colors text-xs"
        >
          <Command size={13} />
          <span>Commands</span>
          <span className="flex items-center gap-0.5">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>

        <ThemeToggle />

        <WorkspaceMenu />

        <button
          onClick={run}
          disabled={running}
          className={classNames(
            "flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-semibold transition-all",
            "bg-accent text-[#05122e] hover:bg-accent-glow shadow-glow disabled:opacity-70"
          )}
        >
          {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} className="fill-current" />}
          {running ? "Running…" : "Run Backtest"}
        </button>
      </div>
    </header>
  );
}

function ThemeToggle() {
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const isDark = theme === "dark";
  return (
    <button
      onClick={toggleTheme}
      title={isDark ? "Switch to day mode" : "Switch to night mode"}
      className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-bg-2 border border-line text-ink-dim hover:text-ink hover:border-line-bright transition-colors"
    >
      {isDark ? <Sun size={14} /> : <Moon size={14} />}
    </button>
  );
}

function WorkspaceMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const saved = useStore((s) => s.saved);
  const result = useStore((s) => s.result);
  const saveCurrent = useStore((s) => s.saveCurrent);
  const removeSaved = useStore((s) => s.removeSaved);
  const loadConfig = useStore((s) => s.loadConfig);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        title="Workspace"
        className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-bg-2 border border-line text-ink-dim hover:text-ink hover:border-line-bright transition-colors"
      >
        <Bookmark size={14} />
      </button>
      {open && (
        <div className="absolute top-full mt-1.5 right-0 w-72 rounded-xl bg-bg-2 border border-line shadow-panel p-1.5 z-30 animate-fade-in">
          <MenuItem icon={<Save size={13} />} onClick={() => { saveCurrent(); }}>
            Save current strategy
          </MenuItem>
          <MenuItem icon={<Download size={13} />} disabled={!result} onClick={() => result && exportTradesCsv(result)}>
            Export trades (CSV)
          </MenuItem>
          <MenuItem icon={<FileJson size={13} />} disabled={!result} onClick={() => result && exportResultJson(result)}>
            Export result (JSON)
          </MenuItem>

          <div className="px-2 pt-2 pb-1 text-[10px] uppercase tracking-wider text-ink-faint font-semibold flex items-center gap-1.5">
            <FolderOpen size={11} /> Saved strategies
          </div>
          <div className="max-h-60 overflow-y-auto scroll-thin">
            {saved.length === 0 && <div className="px-2.5 py-3 text-[11px] text-ink-faint text-center">Nothing saved yet</div>}
            {saved.map((s) => (
              <div key={s.id} className="group flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-bg-3 transition-colors">
                <button className="flex-1 text-left min-w-0" onClick={() => { loadConfig(s.config); setOpen(false); }}>
                  <div className="text-[12px] text-ink truncate">{s.name}</div>
                  <div className="text-[10px] text-ink-faint flex items-center gap-2 font-mono">
                    <span>{s.config.symbol}·{s.config.timeframe}</span>
                    <span className={s.returnPct >= 0 ? "text-pos" : "text-neg"}>{fmtPct(s.returnPct)}</span>
                    <span>{fmtDate(Math.floor(s.savedAt / 1000))}</span>
                  </div>
                </button>
                <button onClick={() => removeSaved(s.id)} className="opacity-0 group-hover:opacity-100 h-6 w-6 inline-flex items-center justify-center rounded text-ink-faint hover:text-neg transition-all">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon, children, onClick, disabled }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12px] text-ink-dim hover:text-ink hover:bg-bg-3 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
    >
      <span className="text-ink-faint">{icon}</span>
      {children}
    </button>
  );
}

function SymbolPicker({ symbol, onChange }: { symbol: string; onChange: (s: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const meta = getSymbolMeta(symbol);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 h-8 pl-2.5 pr-2 rounded-lg bg-bg-2 border border-line hover:border-line-bright transition-colors"
      >
        <Activity size={13} className="text-accent" />
        <span className="text-[13px] font-semibold">{meta.symbol}</span>
        <span className="text-[11px] text-ink-faint hidden md:inline">{meta.name}</span>
        <ChevronDown size={13} className="text-ink-faint" />
      </button>
      {open && (
        <div className="absolute top-full mt-1.5 left-0 w-64 rounded-xl bg-bg-2 border border-line shadow-panel p-1.5 z-30 animate-fade-in">
          {SYMBOLS.map((s) => (
            <button
              key={s.symbol}
              onClick={() => {
                onChange(s.symbol);
                setOpen(false);
              }}
              className={classNames(
                "w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors",
                s.symbol === symbol ? "bg-bg-3 text-ink" : "text-ink-dim hover:bg-bg-3 hover:text-ink"
              )}
            >
              <span className="flex items-center gap-2">
                <span className="text-[13px] font-semibold w-16">{s.symbol}</span>
                <span className="text-[11px] text-ink-faint">{s.name}</span>
              </span>
              <span className="text-[9px] uppercase tracking-wide text-ink-faint px-1.5 py-0.5 rounded bg-bg-1 border border-line">{s.assetClass}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
