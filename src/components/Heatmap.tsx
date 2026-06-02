import { useState } from "react";
import type { OptimizeCell, OptimizeResult } from "../lib/types";
import { fmtNum, classNames } from "../lib/format";

// Color scale: low → red, mid → grey, high → green (relative to grid range).
function cellColor(v: number, min: number, max: number): string {
  if (max === min) return "rgba(110,159,255,0.25)";
  const t = (v - min) / (max - min); // 0..1
  if (t < 0.5) {
    const k = t / 0.5; // 0..1 red→grey
    const a = 0.12 + (1 - k) * 0.5;
    return `rgba(255,90,106,${a.toFixed(3)})`;
  }
  const k = (t - 0.5) / 0.5; // grey→green
  const a = 0.12 + k * 0.55;
  return `rgba(31,209,122,${a.toFixed(3)})`;
}

export default function Heatmap({ result }: { result: OptimizeResult }) {
  const [hover, setHover] = useState<OptimizeCell | null>(null);
  const metrics = result.cells.map((c) => c.metric);
  const min = Math.min(...metrics);
  const max = Math.max(...metrics);

  const xs = [...new Set(result.cells.map((c) => c.x))].sort((a, b) => a - b);
  const ys = result.yAxis ? [...new Set(result.cells.map((c) => c.y as number))].sort((a, b) => a - b) : [undefined];
  const cellOf = (x: number, y?: number) =>
    result.cells.find((c) => c.x === x && (y === undefined || c.y === y));

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 text-[10.5px] text-ink-faint">
        <span>objective: <span className="text-ink-dim font-mono">{result.objective}</span></span>
        <span className="flex items-center gap-1">
          low <span className="h-2.5 w-16 rounded" style={{ background: "linear-gradient(90deg, rgb(var(--neg)), rgb(var(--bg-3)), rgb(var(--pos)))" }} /> high
        </span>
        <span className="ml-auto">best <span className="text-pos font-mono">{fmtNum(result.best.metric)}</span> vs base <span className="font-mono">{fmtNum(result.baseline)}</span></span>
      </div>

      <div className="overflow-auto scroll-thin">
        <div className="inline-block">
          {/* x header */}
          <div className="flex">
            <div className="w-12 shrink-0" />
            {xs.map((x) => (
              <div key={x} className="w-10 shrink-0 text-center text-[9px] text-ink-faint font-mono pb-1">{x}</div>
            ))}
          </div>
          {ys.map((y) => (
            <div key={String(y)} className="flex items-center">
              <div className="w-12 shrink-0 text-right pr-2 text-[9px] text-ink-faint font-mono">{y ?? ""}</div>
              {xs.map((x) => {
                const cell = cellOf(x, y);
                if (!cell) return <div key={x} className="w-10 h-9 shrink-0" />;
                const isBest = cell === result.best || (cell.x === result.best.x && cell.y === result.best.y);
                return (
                  <button
                    key={x}
                    onMouseEnter={() => setHover(cell)}
                    onMouseLeave={() => setHover(null)}
                    className={classNames(
                      "w-10 h-9 shrink-0 m-[1px] rounded-[3px] flex items-center justify-center text-[9px] font-mono transition-transform hover:scale-110 hover:z-10",
                      isBest && "ring-2 ring-accent"
                    )}
                    style={{ background: cellColor(cell.metric, min, max) }}
                  >
                    <span className="text-ink/80">{fmtNum(cell.metric, 1)}</span>
                  </button>
                );
              })}
            </div>
          ))}
          <div className="flex mt-1">
            <div className="w-12 shrink-0" />
            <div className="text-[9px] text-ink-faint font-mono">{result.xAxis.label} →</div>
          </div>
        </div>
      </div>

      {/* hover detail */}
      <div className="h-9 rounded-lg bg-bg-2 border border-line px-3 flex items-center text-[11px] font-mono">
        {hover ? (
          <div className="flex items-center gap-4 text-ink-dim animate-fade-in">
            <span>{result.xAxis.label}=<span className="text-ink">{hover.x}</span></span>
            {result.yAxis && <span>{result.yAxis.label}=<span className="text-ink">{hover.y}</span></span>}
            <span className={hover.returnPct >= 0 ? "text-pos" : "text-neg"}>ret {hover.returnPct}%</span>
            <span>sharpe {hover.sharpe}</span>
            <span className="text-neg">dd {hover.maxDdPct}%</span>
            <span className="text-ink-faint">{hover.trades} trades</span>
          </div>
        ) : (
          <span className="text-ink-faint">Hover a cell for details · {result.cells.length} combinations tested</span>
        )}
      </div>
    </div>
  );
}
