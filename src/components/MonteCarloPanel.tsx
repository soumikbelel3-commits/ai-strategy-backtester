import { Loader2, Play, Dices, AlertTriangle } from "lucide-react";
import { useStore } from "../store/useStore";
import { Select } from "./ui";
import MonteFan from "./MonteFan";
import Histogram from "./Histogram";
import { fmtPct, fmtNum, classNames } from "../lib/format";

export default function MonteCarloPanel() {
  const monte = useStore((s) => s.monte);
  const setMonte = useStore((s) => s.setMonte);
  const runMonte = useStore((s) => s.runMonte);
  const result = useStore((s) => s.result);
  const res = monte.result;
  const enoughTrades = (result?.trades.length ?? 0) >= 5;

  return (
    <div className="h-full flex flex-col bg-bg-0">
      <div className="shrink-0 border-b border-line-soft bg-bg-1 px-3.5 py-2.5 flex flex-wrap items-center gap-2.5">
        <span className="flex items-center gap-1.5 text-[12px] font-semibold mr-1">
          <Dices size={14} className="text-accent" /> Monte Carlo Simulation
        </span>
        <label className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-wide text-ink-faint">Simulations</span>
          <Select value={monte.sims} onChange={(v) => setMonte({ sims: Number(v), result: null })} options={[500, 1000, 2000, 5000].map((n) => ({ value: n, label: n.toLocaleString() }))} />
        </label>
        <button
          onClick={runMonte}
          disabled={monte.running || !enoughTrades}
          title={enoughTrades ? "" : "Need at least 5 trades — run a backtest first"}
          className="ml-auto flex items-center gap-1.5 h-7 px-3 rounded-lg bg-accent text-[#05122e] text-[11.5px] font-semibold hover:bg-accent-glow disabled:opacity-50 transition-colors"
        >
          {monte.running ? <Loader2 size={13} className="animate-spin" /> : <Play size={12} className="fill-current" />}
          {monte.running ? "Simulating…" : "Run Simulation"}
        </button>
      </div>

      <div className="flex-1 overflow-auto scroll-thin p-4">
        {!res && !monte.running && (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <Dices size={22} className="text-ink-faint mb-2" />
            <p className="text-[13px] text-ink-dim font-medium">Stress-test the edge</p>
            <p className="text-[11.5px] text-ink-faint mt-1 max-w-[330px]">
              Resamples your trades with replacement across thousands of randomized sequences to
              reveal the distribution of outcomes — and how often the strategy blows up.
            </p>
            {!enoughTrades && (
              <p className="text-[11px] text-warn mt-2 flex items-center gap-1">
                <AlertTriangle size={12} /> Current backtest has too few trades to simulate.
              </p>
            )}
          </div>
        )}
        {monte.running && (
          <div className="h-full flex items-center justify-center text-ink-faint text-[12px] gap-2">
            <Loader2 size={14} className="animate-spin" /> Running {monte.sims.toLocaleString()} paths…
          </div>
        )}
        {res && !monte.running && (
          <div className="space-y-4 animate-fade-in">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
              <Big label="Median Return" value={fmtPct(res.p50Return)} tone={res.p50Return >= 0 ? "pos" : "neg"} />
              <Big label="Prob. of Profit" value={`${res.probProfitPct}%`} tone={res.probProfitPct >= 50 ? "pos" : "warn"} />
              <Big label="Median Max DD" value={fmtPct(res.p50MaxDd)} tone="neg" />
              <Big label="Risk of Ruin" value={`${res.riskOfRuinPct}%`} tone={res.riskOfRuinPct > 5 ? "neg" : "pos"} hint="P(drawdown > 50%)" />
            </div>

            <div className="rounded-xl bg-bg-1 border border-line overflow-hidden">
              <div className="h-8 px-3 flex items-center justify-between text-[11px] uppercase tracking-wider text-ink-faint font-semibold border-b border-line-soft">
                <span>Equity paths (×{res.paths.length} shown of {res.sims.toLocaleString()})</span>
                <span className="text-accent-glow normal-case tracking-normal font-mono">— median</span>
              </div>
              <div className="relative h-52">
                <MonteFan paths={res.paths} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <Dist title="Final return distribution" unit="%" values={res.finalReturns}
                markers={[
                  { value: res.p5Return, label: "P5", color: "#ff5a6a" },
                  { value: res.p50Return, label: "P50", color: "#8ab4ff" },
                  { value: res.p95Return, label: "P95", color: "#1fd17a" },
                ]}
                rows={[
                  ["5th percentile", fmtPct(res.p5Return), res.p5Return >= 0 ? "pos" : "neg"],
                  ["Median", fmtPct(res.p50Return), res.p50Return >= 0 ? "pos" : "neg"],
                  ["95th percentile", fmtPct(res.p95Return), "pos"],
                ]}
              />
              <Dist title="Max drawdown distribution" unit="%" values={res.maxDrawdowns}
                markers={[
                  { value: res.p5MaxDd, label: "worst", color: "#ff5a6a" },
                  { value: res.p50MaxDd, label: "median", color: "#8ab4ff" },
                ]}
                rows={[
                  ["Worst (P5)", fmtPct(res.p5MaxDd), "neg"],
                  ["Median", fmtPct(res.p50MaxDd), "neg"],
                  ["Mildest (P95)", fmtPct(res.p95MaxDd), "neg"],
                ]}
              />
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

function Dist({
  title,
  values,
  unit,
  markers,
  rows,
}: {
  title: string;
  values: number[];
  unit: string;
  markers: { value: number; label: string; color: string }[];
  rows: [string, string, string][];
}) {
  return (
    <div className="rounded-xl bg-bg-1 border border-line p-3.5">
      <div className="text-[11px] uppercase tracking-wider text-ink-faint font-semibold mb-3">{title}</div>
      <Histogram values={values} unit={unit} markers={markers} height={130} />
      <div className="mt-3 grid grid-cols-3 gap-2">
        {rows.map(([label, value, tone]) => (
          <div key={label} className="text-center">
            <div className="text-[9px] uppercase tracking-wide text-ink-faint">{label}</div>
            <div className={classNames("text-[13px] font-mono font-semibold", tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : "text-ink")}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
