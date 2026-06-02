import { Loader2, Play, Grid3x3, Wand2, Check } from "lucide-react";
import { useStore } from "../store/useStore";
import { optimizableParams, OBJECTIVES } from "../lib/optimize";
import type { ObjectiveKey, StrategyParams } from "../lib/types";
import { Select } from "./ui";
import Heatmap from "./Heatmap";
import { fmtNum, fmtPct, classNames } from "../lib/format";

export default function OptimizePanel() {
  const config = useStore((s) => s.config);
  const opt = useStore((s) => s.optimize);
  const setOptimize = useStore((s) => s.setOptimize);
  const runOptimize = useStore((s) => s.runOptimize);
  const applyBest = useStore((s) => s.applyBest);

  const params = optimizableParams(config.kind);
  const paramOpts = params.map((p) => ({ value: p.param as string, label: p.label }));
  const yOpts = [{ value: "none", label: "— none (1D) —" }, ...paramOpts.filter((p) => p.value !== opt.xParam)];

  const top = opt.result
    ? [...opt.result.cells].sort((a, b) => b.metric - a.metric).slice(0, 6)
    : [];

  return (
    <div className="h-full flex flex-col bg-bg-0">
      {/* controls */}
      <div className="shrink-0 border-b border-line-soft bg-bg-1 px-3.5 py-2.5 flex flex-wrap items-center gap-2.5">
        <span className="flex items-center gap-1.5 text-[12px] font-semibold mr-1">
          <Grid3x3 size={14} className="text-accent" /> Parameter Optimizer
        </span>
        <Ctl label="X">
          <Select
            value={opt.xParam as string}
            onChange={(v) => setOptimize({ xParam: v as keyof StrategyParams, result: null })}
            options={paramOpts}
          />
        </Ctl>
        <Ctl label="Y">
          <Select
            value={opt.yParam as string}
            onChange={(v) => setOptimize({ yParam: v as any, result: null })}
            options={yOpts}
          />
        </Ctl>
        <Ctl label="Objective">
          <Select
            value={opt.objective}
            onChange={(v) => setOptimize({ objective: v as ObjectiveKey, result: null })}
            options={OBJECTIVES.map((o) => ({ value: o.key, label: o.label }))}
          />
        </Ctl>
        <button
          onClick={runOptimize}
          disabled={opt.running}
          className="ml-auto flex items-center gap-1.5 h-7 px-3 rounded-lg bg-accent text-[#05122e] text-[11.5px] font-semibold hover:bg-accent-glow disabled:opacity-60 transition-colors"
        >
          {opt.running ? <Loader2 size={13} className="animate-spin" /> : <Play size={12} className="fill-current" />}
          {opt.running ? "Sweeping…" : "Run Sweep"}
        </button>
      </div>

      <div className="flex-1 overflow-auto scroll-thin p-4">
        {!opt.result && !opt.running && (
          <Empty />
        )}
        {opt.running && (
          <div className="h-full flex items-center justify-center text-ink-faint text-[12px] gap-2">
            <Loader2 size={14} className="animate-spin" /> Running grid search…
          </div>
        )}
        {opt.result && !opt.running && (
          <div className="space-y-4 animate-fade-in">
            <div className="rounded-xl bg-bg-1 border border-line p-3.5">
              <Heatmap result={opt.result} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* best */}
              <div className="rounded-xl bg-gradient-to-b from-accent/10 to-transparent border border-accent/25 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-ink-faint font-semibold">Best combination</span>
                  <button
                    onClick={applyBest}
                    className="flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-accent text-[#05122e] text-[11px] font-semibold hover:bg-accent-glow transition-colors"
                  >
                    <Wand2 size={12} /> Apply & Run
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] font-mono">
                  <Stat label={opt.result.xAxis.label} value={String(opt.result.best.x)} />
                  {opt.result.yAxis && <Stat label={opt.result.yAxis.label} value={String(opt.result.best.y)} />}
                  <Stat label="objective" value={fmtNum(opt.result.best.metric)} tone="accent" />
                  <Stat label="return" value={fmtPct(opt.result.best.returnPct)} tone={opt.result.best.returnPct >= 0 ? "pos" : "neg"} />
                  <Stat label="sharpe" value={fmtNum(opt.result.best.sharpe)} />
                  <Stat label="max dd" value={fmtPct(opt.result.best.maxDdPct)} tone="neg" />
                </div>
                <p className="text-[10.5px] text-warn/90 mt-2.5 leading-snug">
                  ⚠ In-sample optimum. Always confirm with Walk-Forward before trusting it — the
                  best grid cell is the most overfit by construction.
                </p>
              </div>

              {/* ranked table */}
              <div className="rounded-xl bg-bg-1 border border-line overflow-hidden">
                <div className="h-8 px-3 flex items-center text-[11px] uppercase tracking-wider text-ink-faint font-semibold border-b border-line-soft">
                  Top results
                </div>
                <table className="w-full text-[11px] font-mono">
                  <thead>
                    <tr className="text-ink-faint text-[9.5px] uppercase">
                      <th className="text-left px-3 py-1.5">{opt.result.xAxis.label}</th>
                      {opt.result.yAxis && <th className="text-left px-2 py-1.5">{opt.result.yAxis.label}</th>}
                      <th className="text-right px-2 py-1.5">obj</th>
                      <th className="text-right px-2 py-1.5">ret</th>
                      <th className="text-right px-3 py-1.5">dd</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top.map((c, i) => (
                      <tr key={i} className={classNames("border-t border-line-soft", i === 0 && "bg-accent/5")}>
                        <td className="px-3 py-1.5 text-ink">{c.x}</td>
                        {opt.result!.yAxis && <td className="px-2 py-1.5 text-ink">{c.y}</td>}
                        <td className="px-2 py-1.5 text-right text-accent-glow">{fmtNum(c.metric)}</td>
                        <td className={classNames("px-2 py-1.5 text-right", c.returnPct >= 0 ? "text-pos" : "text-neg")}>{c.returnPct}%</td>
                        <td className="px-3 py-1.5 text-right text-neg">{c.maxDdPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Ctl({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="text-[10px] uppercase tracking-wide text-ink-faint">{label}</span>
      {children}
    </label>
  );
}
function Stat({ label, value, tone }: { label: string; value: string; tone?: "pos" | "neg" | "accent" }) {
  return (
    <span className="flex flex-col">
      <span className="text-[9px] uppercase tracking-wide text-ink-faint">{label}</span>
      <span className={classNames(tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : tone === "accent" ? "text-accent-glow" : "text-ink")}>{value}</span>
    </span>
  );
}
function Empty() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center">
      <Grid3x3 size={22} className="text-ink-faint mb-2" />
      <p className="text-[13px] text-ink-dim font-medium">Grid-search your parameters</p>
      <p className="text-[11.5px] text-ink-faint mt-1 max-w-[300px]">
        Pick one or two parameters and an objective, then run a sweep to see a performance
        heatmap across the whole parameter space.
      </p>
    </div>
  );
}
