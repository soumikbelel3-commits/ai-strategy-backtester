import { TrendingUp, Activity, ListOrdered, BarChart3, Layers, CalendarDays, Scale } from "lucide-react";
import { useStore } from "../store/useStore";
import { fmtPct, fmtNum, fmtMoney, fmtPrice, fmtDateTime, classNames } from "../lib/format";
import type { Metrics, ResultTab } from "../lib/types";
import PerfChart from "./PerfChart";
import Histogram from "./Histogram";
import MonthlyReturns from "./MonthlyReturns";
import { Pill } from "./ui";

export default function ResultsPanel() {
  const result = useStore((s) => s.result);
  const running = useStore((s) => s.running);
  const tab = useStore((s) => s.resultTab);
  const setTab = useStore((s) => s.setResultTab);

  if (!result) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center px-6">
        <div className="h-10 w-10 rounded-xl bg-bg-2 border border-line flex items-center justify-center mb-3">
          <BarChart3 size={18} className="text-ink-faint" />
        </div>
        <p className="text-[13px] text-ink-dim font-medium">No results yet</p>
        <p className="text-[11.5px] text-ink-faint mt-1 max-w-[220px]">
          Generate a strategy with the AI Copilot or configure one manually, then run a backtest.
        </p>
      </div>
    );
  }

  const m = result.metrics;

  return (
    <div className="h-full flex flex-col">
      <div className="px-3.5 pt-3 pb-2.5 border-b border-line-soft shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-semibold truncate">{result.config.name}</span>
            <Pill tone={m.totalReturnPct >= 0 ? "pos" : "neg"}>{m.totalReturnPct >= 0 ? "profitable" : "losing"}</Pill>
          </div>
          {running && <span className="text-[10px] text-accent animate-pulseDot shrink-0">re-running…</span>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <HeroStat label="Total Return" value={fmtPct(m.totalReturnPct)} tone={m.totalReturnPct >= 0 ? "pos" : "neg"} sub={`α ${fmtPct(m.alphaPct)} vs B&H`} />
          <HeroStat label="Final Equity" value={fmtMoney(m.finalEquity)} sub={`from ${fmtMoney(result.startEquity)}`} />
        </div>
      </div>

      <div className="flex items-center gap-0.5 px-2 pt-2 shrink-0 overflow-x-auto scroll-thin">
        {(
          [
            { id: "overview", label: "Metrics", icon: Activity },
            { id: "analytics", label: "Analytics", icon: CalendarDays },
            { id: "equity", label: "Equity", icon: TrendingUp },
            { id: "trades", label: "Trades", icon: ListOrdered },
          ] as { id: ResultTab; label: string; icon: typeof Activity }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={classNames(
                "flex items-center gap-1.5 px-2.5 h-7 rounded-md text-[11.5px] font-medium transition-colors whitespace-nowrap",
                active ? "bg-bg-3 text-ink border border-line" : "text-ink-dim hover:text-ink border border-transparent"
              )}
            >
              <Icon size={12} />
              {t.label}
              {t.id === "trades" && <span className="text-[9px] text-ink-faint">({result.trades.length})</span>}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-3">
        {tab === "overview" && <Overview m={m} />}
        {tab === "analytics" && <Analytics />}
        {tab === "equity" && <EquityView />}
        {tab === "trades" && <TradesView />}
      </div>
    </div>
  );
}

function HeroStat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "pos" | "neg" }) {
  return (
    <div className="rounded-lg bg-bg-2 border border-line px-2.5 py-2">
      <div className="text-[10px] text-ink-faint uppercase tracking-wide">{label}</div>
      <div className={classNames("text-[17px] font-semibold tnum mt-0.5", tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : "text-ink")}>{value}</div>
      {sub && <div className="text-[10px] text-ink-faint mt-0.5">{sub}</div>}
    </div>
  );
}

function Cell({ label, value, tone }: { label: string; value: string; tone?: "pos" | "neg" | "neutral" }) {
  return (
    <div className="rounded-lg bg-bg-2 border border-line px-2.5 py-2">
      <div className="text-[10px] text-ink-faint uppercase tracking-wide truncate">{label}</div>
      <div className={classNames("text-[15px] font-semibold tnum mt-0.5", tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : "text-ink")}>{value}</div>
    </div>
  );
}

function Overview({ m }: { m: Metrics }) {
  const cells: { label: string; value: string; tone?: "pos" | "neg" | "neutral" }[] = [
    { label: "CAGR", value: fmtPct(m.cagrPct), tone: m.cagrPct >= 0 ? "pos" : "neg" },
    { label: "Sharpe", value: fmtNum(m.sharpe), tone: m.sharpe >= 1 ? "pos" : m.sharpe < 0 ? "neg" : "neutral" },
    { label: "Sortino", value: fmtNum(m.sortino), tone: m.sortino >= 1 ? "pos" : m.sortino < 0 ? "neg" : "neutral" },
    { label: "Max Drawdown", value: fmtPct(m.maxDrawdownPct), tone: "neg" },
    { label: "Calmar", value: fmtNum(m.calmar), tone: m.calmar >= 1 ? "pos" : "neutral" },
    { label: "Win Rate", value: fmtPct(m.winRatePct, 1, false), tone: m.winRatePct >= 50 ? "pos" : "neutral" },
    { label: "Profit Factor", value: fmtNum(m.profitFactor), tone: m.profitFactor >= 1.5 ? "pos" : m.profitFactor < 1 ? "neg" : "neutral" },
    { label: "Expectancy", value: fmtPct(m.expectancy), tone: m.expectancy >= 0 ? "pos" : "neg" },
    { label: "Volatility", value: fmtPct(m.volatilityPct, 1, false) },
    { label: "Trades", value: String(m.trades) },
    { label: "Avg Win", value: fmtPct(m.avgWinPct), tone: "pos" },
    { label: "Avg Loss", value: fmtPct(m.avgLossPct), tone: "neg" },
    { label: "Best Trade", value: fmtPct(m.bestTradePct), tone: "pos" },
    { label: "Worst Trade", value: fmtPct(m.worstTradePct), tone: "neg" },
    { label: "Avg Hold", value: `${fmtNum(m.avgBars, 0)} bars` },
    { label: "Exposure", value: fmtPct(m.exposurePct, 0, false) },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {cells.map((c) => (
        <Cell key={c.label} {...c} />
      ))}
    </div>
  );
}

function Analytics() {
  const result = useStore((s) => s.result)!;
  const m = result.metrics;
  const tradeRets = result.trades.map((t) => t.pnlPct);

  const ratios: { label: string; value: string; tone?: "pos" | "neg" | "neutral" }[] = [
    { label: "Omega", value: fmtNum(m.omega), tone: m.omega >= 1.3 ? "pos" : m.omega < 1 ? "neg" : "neutral" },
    { label: "Ulcer Index", value: fmtNum(m.ulcerIndex), tone: m.ulcerIndex < 8 ? "pos" : "neg" },
    { label: "Recovery", value: fmtNum(m.recoveryFactor), tone: m.recoveryFactor >= 2 ? "pos" : "neutral" },
    { label: "Tail Ratio", value: fmtNum(m.tailRatio), tone: m.tailRatio >= 1 ? "pos" : "neg" },
    { label: "Payoff", value: fmtNum(m.payoffRatio), tone: m.payoffRatio >= 1.5 ? "pos" : "neutral" },
    { label: "Kelly %", value: fmtPct(m.kellyPct, 0, false), tone: m.kellyPct > 0 ? "pos" : "neg" },
    { label: "Time in DD", value: fmtPct(m.timeInDrawdownPct, 0, false), tone: "neutral" },
    { label: "Win Streak", value: String(m.maxWinStreak), tone: "pos" },
    { label: "Loss Streak", value: String(m.maxLossStreak), tone: "neg" },
    { label: "Avg MAE", value: fmtPct(m.avgMaePct), tone: "neg" },
    { label: "Avg MFE", value: fmtPct(m.avgMfePct), tone: "pos" },
    { label: "Calmar", value: fmtNum(m.calmar), tone: m.calmar >= 1 ? "pos" : "neutral" },
  ];

  return (
    <div className="space-y-3">
      {/* benchmark */}
      <div className="rounded-xl bg-bg-1 border border-line p-3">
        <div className="flex items-center gap-1.5 mb-2">
          <Scale size={12} className="text-accent" />
          <span className="text-[11px] uppercase tracking-wider text-ink-faint font-semibold">Vs Buy &amp; Hold</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <MiniStat label="Strategy" value={fmtPct(m.totalReturnPct)} tone={m.totalReturnPct >= 0 ? "pos" : "neg"} />
          <MiniStat label="Buy & Hold" value={fmtPct(m.benchmarkReturnPct)} tone={m.benchmarkReturnPct >= 0 ? "pos" : "neg"} />
          <MiniStat label="Alpha" value={fmtPct(m.alphaPct)} tone={m.alphaPct >= 0 ? "pos" : "neg"} />
        </div>
      </div>

      {/* advanced ratios */}
      <div>
        <p className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold mb-1.5 px-0.5">Risk-adjusted ratios</p>
        <div className="grid grid-cols-3 gap-2">
          {ratios.map((c) => (
            <div key={c.label} className="rounded-lg bg-bg-2 border border-line px-2 py-1.5">
              <div className="text-[9px] text-ink-faint uppercase tracking-wide truncate">{c.label}</div>
              <div className={classNames("text-[13px] font-semibold tnum mt-0.5", c.tone === "pos" ? "text-pos" : c.tone === "neg" ? "text-neg" : "text-ink")}>{c.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* monthly returns */}
      <div className="rounded-xl bg-bg-1 border border-line p-3">
        <div className="flex items-center gap-1.5 mb-2.5">
          <CalendarDays size={12} className="text-accent" />
          <span className="text-[11px] uppercase tracking-wider text-ink-faint font-semibold">Monthly returns</span>
        </div>
        <MonthlyReturns monthly={result.monthly} />
      </div>

      {/* trade return distribution */}
      {tradeRets.length > 1 && (
        <div className="rounded-xl bg-bg-1 border border-line p-3">
          <div className="flex items-center gap-1.5 mb-2.5">
            <BarChart3 size={12} className="text-accent" />
            <span className="text-[11px] uppercase tracking-wider text-ink-faint font-semibold">Trade return distribution</span>
          </div>
          <Histogram values={tradeRets} bins={21} height={110} unit="%" />
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: "pos" | "neg" }) {
  return (
    <div className="text-center rounded-lg bg-bg-2 border border-line py-2">
      <div className="text-[9px] uppercase tracking-wide text-ink-faint">{label}</div>
      <div className={classNames("text-[14px] font-semibold tnum mt-0.5", tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : "text-ink")}>{value}</div>
    </div>
  );
}

function EquityView() {
  const result = useStore((s) => s.result)!;
  const equity = result.equity.map((e) => ({ time: e.time, value: e.equity }));
  const bench = result.equity.map((e) => ({ time: e.time, value: e.benchmark }));
  const dd = result.equity.map((e) => ({ time: e.time, value: e.drawdown }));
  return (
    <div className="space-y-3">
      <ChartCard title="Equity vs Buy & Hold" icon={<TrendingUp size={12} className="text-pos" />} legend="— B&H">
        <PerfChart data={equity} color="#1fd17a" baseline={result.startEquity} overlay={{ data: bench, color: "#6a6a76" }} />
      </ChartCard>
      <ChartCard title="Drawdown" icon={<Layers size={12} className="text-neg" />}>
        <PerfChart data={dd} color="#ff5a6a" kind="drawdown" baseline={0} />
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, icon, children, legend }: { title: string; icon: React.ReactNode; children: React.ReactNode; legend?: string }) {
  return (
    <div className="rounded-xl bg-bg-1 border border-line overflow-hidden">
      <div className="h-8 flex items-center gap-1.5 px-3 border-b border-line-soft">
        {icon}
        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{title}</span>
        {legend && <span className="ml-auto text-[10px] font-mono text-ink-faint">{legend}</span>}
      </div>
      <div className="relative h-44">{children}</div>
    </div>
  );
}

function TradesView() {
  const result = useStore((s) => s.result)!;
  const sym = result.config.symbol;
  if (result.trades.length === 0) {
    return <div className="text-center text-[12px] text-ink-faint py-8">No trades were triggered for this configuration.</div>;
  }
  return (
    <div className="rounded-xl border border-line overflow-hidden">
      <table className="w-full text-[11px] font-mono">
        <thead>
          <tr className="text-ink-faint bg-bg-2 text-[10px] uppercase tracking-wide">
            <Th>#</Th>
            <Th>Side</Th>
            <Th className="text-right">Entry</Th>
            <Th className="text-right">Exit</Th>
            <Th className="text-right">P&L</Th>
            <Th className="text-right">MAE</Th>
            <Th>Why</Th>
          </tr>
        </thead>
        <tbody>
          {result.trades.map((t) => (
            <tr key={t.id} className="border-t border-line-soft hover:bg-white/[0.02]">
              <Td className="text-ink-faint">{t.id}</Td>
              <Td>
                <span className={t.side === "long" ? "text-pos" : "text-neg"}>{t.side === "long" ? "▲ L" : "▼ S"}</span>
              </Td>
              <Td className="text-right text-ink-dim" title={fmtDateTime(t.entryTime)}>{fmtPrice(t.entryPrice, sym)}</Td>
              <Td className="text-right text-ink-dim" title={fmtDateTime(t.exitTime)}>{fmtPrice(t.exitPrice, sym)}</Td>
              <Td className={classNames("text-right font-semibold", t.pnl >= 0 ? "text-pos" : "text-neg")}>{fmtPct(t.pnlPct)}</Td>
              <Td className="text-right text-neg/70" title="max adverse excursion">{fmtPct(t.maePct)}</Td>
              <Td><ReasonTag reason={t.reason} /></Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={classNames("text-left font-medium px-2.5 py-1.5", className)}>{children}</th>;
}
function Td({ children, className, title }: { children: React.ReactNode; className?: string; title?: string }) {
  return (
    <td className={classNames("px-2.5 py-1.5", className)} title={title}>
      {children}
    </td>
  );
}
function ReasonTag({ reason }: { reason: string }) {
  const map: Record<string, string> = {
    signal: "text-ink-dim",
    stop: "text-neg",
    target: "text-pos",
    trail: "text-warn",
    time: "text-accent-glow",
    eod: "text-ink-faint",
  };
  return <span className={classNames("text-[10px]", map[reason])}>{reason}</span>;
}
