import { useEffect, useMemo, useState } from "react";
import { Search, Play, Sparkles, SlidersHorizontal, Activity, CornerDownLeft, Grid3x3, FastForward, Dices, LineChart, FileCode2, Save, BarChart3, CalendarDays, BookOpen, Boxes, Settings as SettingsIcon } from "lucide-react";
import { useStore } from "../store/useStore";
import { SYMBOLS } from "../lib/data";
import { STRATEGY_LIBRARY } from "../lib/strategies";
import { classNames } from "../lib/format";
import { Kbd } from "./ui";

interface Cmd {
  id: string;
  label: string;
  group: string;
  icon: React.ReactNode;
  run: () => void;
  hint?: string;
}

export default function CommandPalette() {
  const open = useStore((s) => s.paletteOpen);
  const togglePalette = useStore((s) => s.togglePalette);
  const setMode = useStore((s) => s.setMode);
  const setKind = useStore((s) => s.setKind);
  const setSymbol = useStore((s) => s.setSymbol);
  const run = useStore((s) => s.run);
  const setCenterTab = useStore((s) => s.setCenterTab);
  const setResultTab = useStore((s) => s.setResultTab);
  const runOptimize = useStore((s) => s.runOptimize);
  const runWalk = useStore((s) => s.runWalk);
  const runMonte = useStore((s) => s.runMonte);
  const saveCurrent = useStore((s) => s.saveCurrent);

  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<Cmd[]>(() => {
    const close = () => togglePalette(false);
    const list: Cmd[] = [
      { id: "run", label: "Run Backtest", group: "Actions", icon: <Play size={14} />, hint: "⌘↵", run: () => { run(); close(); } },
      { id: "opt", label: "Run Parameter Sweep", group: "Actions", icon: <Grid3x3 size={14} />, run: () => { setCenterTab("optimize"); runOptimize(); close(); } },
      { id: "wf", label: "Run Walk-Forward", group: "Actions", icon: <FastForward size={14} />, run: () => { setCenterTab("walkforward"); runWalk(); close(); } },
      { id: "mc", label: "Run Monte Carlo", group: "Actions", icon: <Dices size={14} />, run: () => { setCenterTab("montecarlo"); runMonte(); close(); } },
      { id: "save", label: "Save Strategy", group: "Actions", icon: <Save size={14} />, run: () => { saveCurrent(); close(); } },
      { id: "ai", label: "AI Copilot", group: "Mode", icon: <Sparkles size={14} />, run: () => { setMode("ai"); close(); } },
      { id: "manual", label: "Manual Builder", group: "Mode", icon: <SlidersHorizontal size={14} />, run: () => { setMode("manual"); close(); } },
      { id: "docs", label: "Docs", group: "Mode", icon: <BookOpen size={14} />, run: () => { setMode("docs"); close(); } },
      { id: "market", label: "Marketplace", group: "Mode", icon: <Boxes size={14} />, run: () => { setMode("marketplace"); close(); } },
      { id: "settings", label: "Settings", group: "Mode", icon: <SettingsIcon size={14} />, run: () => { setMode("settings"); close(); } },
      { id: "v-chart", label: "View · Chart", group: "View", icon: <LineChart size={14} />, run: () => { setCenterTab("chart"); close(); } },
      { id: "v-opt", label: "View · Optimize", group: "View", icon: <Grid3x3 size={14} />, run: () => { setCenterTab("optimize"); close(); } },
      { id: "v-wf", label: "View · Walk-Forward", group: "View", icon: <FastForward size={14} />, run: () => { setCenterTab("walkforward"); close(); } },
      { id: "v-mc", label: "View · Monte Carlo", group: "View", icon: <Dices size={14} />, run: () => { setCenterTab("montecarlo"); close(); } },
      { id: "v-code", label: "View · Code", group: "View", icon: <FileCode2 size={14} />, run: () => { setCenterTab("code"); close(); } },
      { id: "r-analytics", label: "Results · Analytics", group: "View", icon: <CalendarDays size={14} />, run: () => { setResultTab("analytics"); close(); } },
      { id: "r-overview", label: "Results · Metrics", group: "View", icon: <BarChart3 size={14} />, run: () => { setResultTab("overview"); close(); } },
      ...STRATEGY_LIBRARY.map((s) => ({
        id: `strat-${s.kind}`,
        label: `Strategy · ${s.label}`,
        group: "Strategies",
        icon: <SlidersHorizontal size={14} className="text-accent" />,
        hint: s.family,
        run: () => { setMode("manual"); setKind(s.kind); run(); close(); },
      })),
      ...SYMBOLS.map((s) => ({
        id: `sym-${s.symbol}`,
        label: `Market · ${s.symbol}`,
        group: "Markets",
        icon: <Activity size={14} className="text-accent" />,
        hint: s.name,
        run: () => { setSymbol(s.symbol); run(); close(); },
      })),
    ];
    return list;
  }, [run, setMode, setKind, setSymbol, setCenterTab, setResultTab, runOptimize, runWalk, runMonte, saveCurrent, togglePalette]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => (c.label + " " + (c.hint ?? "")).toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => setActive(0), [query, open]);
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") togglePalette(false);
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((a) => Math.min(a + 1, filtered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        filtered[active]?.run();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, filtered, active, togglePalette]);

  if (!open) return null;
  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4" onClick={() => togglePalette(false)}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in" />
      <div className="relative w-full max-w-[560px] rounded-xl bg-bg-2 border border-line-bright shadow-panel overflow-hidden animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2.5 px-3.5 h-12 border-b border-line">
          <Search size={15} className="text-ink-faint" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Run a command, switch markets, strategies or tools…"
            className="flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-faint outline-none"
          />
          <Kbd>esc</Kbd>
        </div>
        <div className="max-h-[52vh] overflow-y-auto scroll-thin py-1.5">
          {filtered.length === 0 && <div className="px-4 py-6 text-center text-[12px] text-ink-faint">No matching commands</div>}
          {filtered.map((c, i) => {
            const showGroup = c.group !== lastGroup;
            lastGroup = c.group;
            return (
              <div key={c.id}>
                {showGroup && <div className="px-3.5 pt-2 pb-1 text-[10px] uppercase tracking-wider text-ink-faint font-semibold">{c.group}</div>}
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => c.run()}
                  className={classNames("w-full flex items-center gap-2.5 px-3.5 py-2 text-left transition-colors", i === active ? "bg-accent/15 text-ink" : "text-ink-dim hover:bg-bg-3")}
                >
                  <span className={i === active ? "text-accent" : "text-ink-faint"}>{c.icon}</span>
                  <span className="text-[13px] flex-1">{c.label}</span>
                  {c.hint && <span className="text-[10px] text-ink-faint">{c.hint}</span>}
                  {i === active && <CornerDownLeft size={13} className="text-ink-faint" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
