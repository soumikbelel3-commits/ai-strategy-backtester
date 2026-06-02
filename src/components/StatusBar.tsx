import { GitBranch, Circle, Zap, Database, Clock } from "lucide-react";
import { useStore } from "../store/useStore";
import { fmtPct } from "../lib/format";
import type { BuilderMode } from "../lib/types";

const MODE_LABEL: Record<BuilderMode, string> = {
  ai: "AI Copilot",
  manual: "Manual",
  docs: "Docs",
  marketplace: "Marketplace",
  settings: "Settings",
};

export default function StatusBar() {
  const result = useStore((s) => s.result);
  const running = useStore((s) => s.running);
  const config = useStore((s) => s.config);
  const mode = useStore((s) => s.mode);
  const lastRunAt = useStore((s) => s.lastRunAt);

  return (
    <footer className="h-6 shrink-0 flex items-center gap-3 px-3 border-t border-line bg-bg-1 text-[10.5px] text-ink-faint font-mono select-none">
      <span className="flex items-center gap-1 text-ink-dim">
        <GitBranch size={11} />
        edgebuild/playground
      </span>
      <span className="flex items-center gap-1">
        <Circle size={7} className={running ? "fill-warn text-warn animate-pulseDot" : "fill-pos text-pos"} />
        {running ? "running" : "ready"}
      </span>
      <span className="flex items-center gap-1">
        <Zap size={11} className="text-accent" />
        {MODE_LABEL[mode] ?? "Playground"}
      </span>

      <div className="ml-auto flex items-center gap-3">
        {result && (
          <>
            <span className="flex items-center gap-1">
              <Database size={11} />
              {result.candles.length} bars
            </span>
            <span>{result.trades.length} trades</span>
            <span title="sizing model">{config.risk.sizingModel}</span>
            <span className={result.metrics.totalReturnPct >= 0 ? "text-pos" : "text-neg"}>
              {fmtPct(result.metrics.totalReturnPct)}
            </span>
            <span className={result.metrics.alphaPct >= 0 ? "text-pos" : "text-neg"} title="alpha vs buy & hold">
              α {fmtPct(result.metrics.alphaPct)}
            </span>
          </>
        )}
        {lastRunAt && (
          <span className="flex items-center gap-1">
            <Clock size={11} />
            {new Date(lastRunAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        )}
        <span className="text-ink-faint/60">engine v1.0 · {config.symbol}:{config.timeframe}</span>
      </div>
    </footer>
  );
}
