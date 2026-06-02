import { Sparkles, CornerDownLeft, Loader2, Check, Lightbulb, Wand2 } from "lucide-react";
import { useStore } from "../store/useStore";
import { PROMPT_SUGGESTIONS } from "../lib/ai";
import { strategyMeta } from "../lib/strategies";
import { Pill } from "./ui";
import { classNames } from "../lib/format";
import { useEffect, useRef } from "react";

export default function SidebarAI() {
  const ai = useStore((s) => s.ai);
  const config = useStore((s) => s.config);
  const setPrompt = useStore((s) => s.setPrompt);
  const runAi = useStore((s) => s.runAi);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
      e.preventDefault();
      runAi();
    }
  };

  const stepsEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    stepsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [ai.steps.length]);

  const hasResult = ai.hypothesis && !ai.thinking;

  return (
    <div className="flex flex-col h-full">
      <div className="px-3.5 h-11 flex items-center gap-2 border-b border-line-soft shrink-0">
        <Sparkles size={14} className="text-accent" />
        <span className="text-[13px] font-semibold">AI Copilot</span>
        <Pill tone="accent">beta</Pill>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-3.5 space-y-4">
        {/* prompt box */}
        <div className="rounded-xl bg-bg-2 border border-line focus-within:border-accent/50 focus-within:glow-ring transition-all overflow-hidden">
          <textarea
            ref={taRef}
            value={ai.prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={onKey}
            rows={3}
            placeholder="Describe a strategy in plain English…
e.g. Give me a BTC trend strategy that works in bear markets"
            className="w-full resize-none bg-transparent px-3 py-2.5 text-[13px] text-ink placeholder:text-ink-faint outline-none scroll-thin"
          />
          <div className="flex items-center justify-between px-2.5 py-1.5 border-t border-line-soft">
            <span className="text-[10px] text-ink-faint flex items-center gap-1">
              <Lightbulb size={11} /> rule-based compiler · no key needed
            </span>
            <button
              onClick={() => runAi()}
              disabled={ai.thinking || !ai.prompt.trim()}
              className="flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-accent text-[#05122e] text-[11px] font-semibold hover:bg-accent-glow disabled:opacity-50 transition-colors"
            >
              {ai.thinking ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
              Generate
              <CornerDownLeft size={11} className="opacity-70" />
            </button>
          </div>
        </div>

        {/* suggestions */}
        {!hasResult && !ai.thinking && (
          <div className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold px-0.5">
              Try a prompt
            </p>
            {PROMPT_SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setPrompt(s);
                  runAi(s);
                }}
                className="w-full text-left text-[12px] text-ink-dim hover:text-ink px-2.5 py-2 rounded-lg bg-bg-2 border border-line hover:border-line-bright transition-colors leading-snug"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* reasoning trace */}
        {(ai.thinking || ai.steps.length > 0) && (
          <div className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold px-0.5">
              Reasoning
            </p>
            <div className="rounded-xl bg-bg-2 border border-line p-2.5 space-y-1.5">
              {ai.steps.map((step, i) => (
                <div key={i} className="flex items-start gap-2 text-[11.5px] text-ink-dim animate-fade-in">
                  <Check size={13} className="text-pos mt-0.5 shrink-0" />
                  <span>{step}</span>
                </div>
              ))}
              {ai.thinking && (
                <div className="flex items-center gap-2 text-[11.5px] text-ink-faint">
                  <Loader2 size={13} className="animate-spin" />
                  <span className="animate-pulseDot">analyzing…</span>
                </div>
              )}
              <div ref={stepsEndRef} />
            </div>
          </div>
        )}

        {/* generated strategy */}
        {hasResult && (
          <div className="space-y-3 animate-fade-in">
            <div className="rounded-xl bg-gradient-to-b from-accent/10 to-transparent border border-accent/25 p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-ink">{config.name}</span>
                <Pill tone="accent">{strategyMeta(config.kind).family}</Pill>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                <Pill>{config.symbol}</Pill>
                <Pill>{config.timeframe}</Pill>
                <Pill>{config.side}</Pill>
                <Pill>{config.risk.leverage}x</Pill>
                {config.risk.stopLossPct > 0 && <Pill tone="neg">SL {config.risk.stopLossPct}%</Pill>}
                {config.risk.takeProfitPct > 0 && <Pill tone="pos">TP {config.risk.takeProfitPct}%</Pill>}
              </div>
            </div>

            <Section label="Hypothesis">{ai.hypothesis}</Section>
            <Section label="How it works">{ai.rationale}</Section>

            <button
              onClick={() => runAi()}
              className="w-full h-8 rounded-lg bg-bg-2 border border-line text-[12px] text-ink-dim hover:text-ink hover:border-line-bright transition-colors"
            >
              Regenerate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold mb-1 px-0.5">{label}</p>
      <p className="text-[12px] text-ink-dim leading-relaxed">{children}</p>
    </div>
  );
}
