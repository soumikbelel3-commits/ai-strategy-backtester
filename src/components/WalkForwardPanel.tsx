import { Loader2, Play, FastForward, ShieldCheck } from "lucide-react";
import { useStore } from "../store/useStore";
import { optimizableParams } from "../lib/optimize";
import type { StrategyParams } from "../lib/types";
import { Select } from "./ui";
import PerfChart from "./PerfChart";
import { fmtNum, fmtPct, classNames } from "../lib/format";

export default function WalkForwardPanel() {
  const config = useStore((s) => s.config);
  const walk = useStore((s) => s.walk);
  const setWalk = useStore((s) => s.setWalk);
  const runWalk = useStore((s) => s.runWalk);

  const params = optimizableParams(config.kind);
  const paramOpts = params.map((p) => ({ value: p.param as string, label: p.label }));
  const res = walk.result;

  return (
    <div className="h-full flex flex-col bg-bg-0">
      <div className="shrink-0 border-b border-line-soft bg-bg-1 px-3.5 py-2.5 flex flex-wrap items-center gap-2.5">
        <span className="flex items-center gap-1.5 text-[12px] font-semibold mr-1">
          <FastForward size={14} className="text-accent" /> Walk-Forward Analysis
        </span>
        <label className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-wide text-ink-faint">Optimize</span>
          <Select value={walk.param as string} onChange={(v) => setWalk({ param: v as keyof StrategyParams, result: null })} options={paramOpts} />
        </label>
        <label className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-wide text-ink-faint">Windows</span>
          <Select value={walk.windows} onChange={(v) => setWalk({ windows: Number(v), result: null })} options={[3, 4, 5, 6, 8].map((n) => ({ value: n, label: String(n) }))} />
        </label>
        <button
          onClick={runWalk}
          disabled={walk.running}
          className="ml-auto flex items-center gap-1.5 h-7 px-3 rounded-lg bg-accent text-[#05122e] text-[11.5px] font-semibold hover:bg-accent-glow disabled:opacity-60 transition-colors"
        >
          {walk.running ? <Loader2 size={13} className="animate-spin" /> : <Play size={12} className="fill-current" />}
          {walk.running ? "Walking…" : "Run Walk-Forward"}
        </button>
      </div>

      <div className="flex-1 overflow-auto scroll-thin p-4">
        {!res && !walk.running && (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <ShieldCheck size={22} className="text-ink-faint mb-2" />
            <p className="text-[13px] text-ink-dim font-medium">The honest overfitting test</p>
            <p className="text-[11.5px] text-ink-faint mt-1 max-w-[330px]">
              Optimizes the parameter on each in-sample window, then trades that value on the
              following unseen out-of-sample window. The stitched OOS curve is what you could
              realistically have traded.
            </p>
          </div>
        )}
        {walk.running && (
          <div className="h-full flex items-center justify-center text-ink-faint text-[12px] gap-2">
            <Loader2 size={14} className="animate-spin" /> Optimizing windows…
          </div>
        )}
        {res && !walk.running && (
          <div className="space-y-4 animate-fade-in">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
              <Big label="OOS Return" value={fmtPct(res.oosReturnPct)} tone={res.oosReturnPct >= 0 ? "pos" : "neg"} />
              <Big label="OOS Sharpe" value={fmtNum(res.oosSharpe)} tone={res.oosSharpe >= 1 ? "pos" : res.oosSharpe < 0 ? "neg" : undefined} />
              <Big label="OOS Max DD" value={fmtPct(res.oosMaxDdPct)} tone="neg" />
              <Big label="WF Efficiency" value={fmtNum(res.efficiency)} tone={res.efficiency >= 0.5 ? "pos" : res.efficiency < 0 ? "neg" : "warn"} hint="OOS ÷ IS return" />
            </div>

            <div className="rounded-xl bg-bg-1 border border-line overflow-hidden">
              <div className="h-8 px-3 flex items-center text-[11px] uppercase tracking-wider text-ink-faint font-semibold border-b border-line-soft">
                Stitched out-of-sample equity
              </div>
              <div className="relative h-48">
                <PerfChart data={res.oosEquity.map((p) => ({ time: p.time, value: p.equity }))} color="#6e9fff" baseline={10000} />
              </div>
            </div>

            <div className="rounded-xl bg-bg-1 border border-line overflow-hidden">
              <div className="h-8 px-3 flex items-center text-[11px] uppercase tracking-wider text-ink-faint font-semibold border-b border-line-soft">
                Per-window detail · optimizing {res.label}
              </div>
              <table className="w-full text-[11px] font-mono">
                <thead>
                  <tr className="text-ink-faint text-[9.5px] uppercase">
                    <th className="text-left px-3 py-1.5">#</th>
                    <th className="text-right px-2 py-1.5">best {res.label}</th>
                    <th className="text-right px-2 py-1.5">IS ret</th>
                    <th className="text-right px-2 py-1.5">OOS ret</th>
                    <th className="text-right px-3 py-1.5">OOS sharpe</th>
                  </tr>
                </thead>
                <tbody>
                  {res.windows.map((w) => (
                    <tr key={w.index} className="border-t border-line-soft hover:bg-white/[0.02]">
                      <td className="px-3 py-1.5 text-ink-faint">{w.index}</td>
                      <td className="px-2 py-1.5 text-right text-accent-glow">{w.bestParam}</td>
                      <td className={classNames("px-2 py-1.5 text-right", w.isReturnPct >= 0 ? "text-ink-dim" : "text-neg/70")}>{w.isReturnPct}%</td>
                      <td className={classNames("px-2 py-1.5 text-right font-semibold", w.oosReturnPct >= 0 ? "text-pos" : "text-neg")}>{w.oosReturnPct}%</td>
                      <td className="px-3 py-1.5 text-right text-ink-dim">{w.oosSharpe}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Big({ label, value, tone, hint }: { label: string; value: string; tone?: "pos" | "neg" | "warn"; hint?: string }) {
  return (
    <div className="rounded-xl bg-bg-1 border border-line px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-wide text-ink-faint">{label}</div>
      <div className={classNames("text-[18px] font-semibold tnum mt-0.5", tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : tone === "warn" ? "text-warn" : "text-ink")}>{value}</div>
      {hint && <div className="text-[9px] text-ink-faint mt-0.5">{hint}</div>}
    </div>
  );
}
