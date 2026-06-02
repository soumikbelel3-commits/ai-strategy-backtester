import { useMemo } from "react";
import { Boxes, Download, TrendingUp, Trophy } from "lucide-react";
import { useStore } from "../store/useStore";
import { MARKETPLACE } from "../lib/marketplace";
import { generateCandles } from "../lib/data";
import { runBacktest } from "../lib/engine";
import { strategyMeta } from "../lib/strategies";
import { fmtPct, fmtNum, classNames } from "../lib/format";
import { Pill } from "./ui";

export default function SidebarMarketplace() {
  const loadConfig = useStore((s) => s.loadConfig);
  const currentName = useStore((s) => s.config.name);

  // backtest every listing once, then rank by total return (leaderboard).
  const ranked = useMemo(() => {
    return MARKETPLACE.map((item) => {
      const candles = generateCandles(item.config.symbol, item.config.timeframe);
      const m = runBacktest(candles, item.config).metrics;
      return { ...item, returnPct: m.totalReturnPct, sharpe: m.sharpe, maxDd: m.maxDrawdownPct, trades: m.trades };
    }).sort((a, b) => b.returnPct - a.returnPct);
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3.5 h-11 flex items-center gap-2 border-b border-line-soft shrink-0">
        <Boxes size={14} className="text-accent" />
        <span className="text-[13px] font-semibold">Marketplace</span>
        <Pill tone="accent">leaderboard</Pill>
      </div>

      <div className="px-3.5 py-2 border-b border-line-soft shrink-0">
        <p className="text-[11px] text-ink-faint leading-snug">
          Community strategies, backtested live on synthetic data and ranked by return. Click
          <span className="text-ink-dim"> Load </span> to drop one into your workspace and tweak it.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-2.5 space-y-2">
        {ranked.map((item, i) => {
          const meta = strategyMeta(item.config.kind);
          const active = item.config.name === currentName;
          return (
            <div
              key={item.config.name}
              className={classNames(
                "rounded-xl border p-2.5 transition-colors",
                active ? "bg-bg-3 border-accent/40" : "bg-bg-2 border-line hover:border-line-bright"
              )}
            >
              <div className="flex items-start gap-2">
                <div className="flex items-center justify-center h-6 w-6 shrink-0 rounded-md bg-bg-1 border border-line text-[11px] font-mono font-semibold text-ink-dim">
                  {i === 0 ? <Trophy size={12} className="text-warn" /> : i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold truncate">{item.config.name}</span>
                    <span className={classNames("text-[13px] font-semibold tnum shrink-0", item.returnPct >= 0 ? "text-pos" : "text-neg")}>
                      {fmtPct(item.returnPct)}
                    </span>
                  </div>
                  <div className="text-[10px] text-ink-faint mt-0.5">{item.author}</div>
                </div>
              </div>

              <p className="text-[10.5px] text-ink-dim mt-1.5 leading-snug">{item.blurb}</p>

              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <Pill>{item.config.symbol}</Pill>
                <Pill>{item.config.timeframe}</Pill>
                <Pill tone={meta.family === "Mean Reversion" ? "pos" : meta.family === "Breakout" ? "warn" : "accent"}>{meta.family}</Pill>
              </div>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-line-soft">
                <div className="flex items-center gap-3 text-[10px] font-mono text-ink-faint">
                  <span className="flex items-center gap-1"><TrendingUp size={10} /> sharpe {fmtNum(item.sharpe)}</span>
                  <span className="text-neg/80">dd {fmtNum(item.maxDd, 0)}%</span>
                  <span>{item.trades}t</span>
                </div>
                <button
                  onClick={() => loadConfig(item.config)}
                  className="flex items-center gap-1 h-6 px-2 rounded-md bg-accent text-[#05122e] text-[10.5px] font-semibold hover:bg-accent-glow transition-colors"
                >
                  <Download size={11} /> Load
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
