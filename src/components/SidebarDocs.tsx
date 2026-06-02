import { BookOpen, Sparkles, SlidersHorizontal, Grid3x3, FastForward, Dices, Keyboard, Activity } from "lucide-react";
import { Kbd, Pill } from "./ui";

export default function SidebarDocs() {
  return (
    <div className="flex flex-col h-full">
      <div className="px-3.5 h-11 flex items-center gap-2 border-b border-line-soft shrink-0">
        <BookOpen size={14} className="text-accent" />
        <span className="text-[13px] font-semibold">Docs</span>
        <Pill>guide</Pill>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-3.5 space-y-4 text-[12px] leading-relaxed text-ink-dim">
        <Section icon={<Activity size={13} className="text-accent" />} title="What is this?">
          A self-contained trading-strategy <span className="text-ink">backtester</span>. Build a
          strategy with the AI Copilot or the manual builder, then test it against historical price
          data and study the results. Everything runs in your browser — no account, no API keys.
        </Section>

        <Section icon={<Sparkles size={13} className="text-accent" />} title="AI Copilot">
          Describe a strategy in plain English (e.g. <em>“BTC trend strategy that works in bear
          markets”</em>). The copilot parses the market, direction, edge type and risk cues, builds a
          full config, and runs the backtest automatically.
        </Section>

        <Section icon={<SlidersHorizontal size={13} className="text-accent" />} title="Manual Builder">
          Pick from 11 classic strategies and hand-tune every parameter: indicator periods,
          direction, position sizing (fixed / volatility-target / Kelly), stops, take-profit, ATR
          trailing stop, a trend regime filter, and trading costs.
        </Section>

        <Section icon={<Grid3x3 size={13} className="text-accent" />} title="Optimizer">
          Grid-search one or two parameters and view a performance <span className="text-ink">heatmap</span>.
          Click “Apply &amp; Run” to adopt the best cell — but remember the in-sample best is the most
          overfit by construction.
        </Section>

        <Section icon={<FastForward size={13} className="text-accent" />} title="Walk-Forward">
          The honest test. Optimizes on each in-sample window, then trades that value on the next
          <span className="text-ink"> unseen </span> window. The stitched out-of-sample curve is what
          you could realistically have traded.
        </Section>

        <Section icon={<Dices size={13} className="text-accent" />} title="Monte Carlo">
          Resamples your trades thousands of times to show the distribution of outcomes — median
          return, drawdown bands, probability of profit and <span className="text-ink">risk of ruin</span>.
        </Section>

        <Section icon={<BookOpen size={13} className="text-accent" />} title="Metrics glossary">
          <dl className="space-y-1.5 mt-1">
            <Def t="Sharpe / Sortino">Return per unit of total / downside volatility (annualized).</Def>
            <Def t="Max Drawdown">Largest peak-to-trough equity drop.</Def>
            <Def t="Calmar">CAGR ÷ max drawdown.</Def>
            <Def t="Profit Factor">Gross profit ÷ gross loss. &gt; 1 is profitable.</Def>
            <Def t="Omega">Probability-weighted gains ÷ losses above a threshold.</Def>
            <Def t="Ulcer Index">RMS of drawdowns — penalizes deep, long dips.</Def>
            <Def t="Alpha">Strategy return minus buy &amp; hold.</Def>
            <Def t="MAE / MFE">Worst / best unrealized excursion during a trade.</Def>
          </dl>
        </Section>

        <Section icon={<Keyboard size={13} className="text-accent" />} title="Shortcuts">
          <div className="space-y-1.5 mt-1">
            <Row k={<><Kbd>⌘</Kbd><Kbd>K</Kbd></>} label="Command palette" />
            <Row k={<><Kbd>⌘</Kbd><Kbd>↵</Kbd></>} label="Run backtest" />
            <Row k={<><Kbd>⌘</Kbd><Kbd>B</Kbd></>} label="Toggle strategy panel" />
          </div>
        </Section>

        <div className="rounded-lg bg-bg-2 border border-line p-2.5 text-[10.5px] text-ink-faint leading-snug">
          ⚠ Educational demo on synthetic data. Not affiliated with EdgeBuild and not financial
          advice.
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        {icon}
        <h3 className="text-[12px] font-semibold text-ink">{title}</h3>
      </div>
      <div>{children}</div>
    </div>
  );
}
function Def({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11.5px] font-medium text-ink inline">{t}: </dt>
      <dd className="text-[11.5px] text-ink-dim inline">{children}</dd>
    </div>
  );
}
function Row({ k, label }: { k: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[11.5px]">{label}</span>
      <span className="flex items-center gap-0.5">{k}</span>
    </div>
  );
}
