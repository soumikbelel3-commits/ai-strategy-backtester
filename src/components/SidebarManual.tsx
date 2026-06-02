import { SlidersHorizontal, Play, RotateCcw, Shield, Gauge, Save, Target } from "lucide-react";
import { useStore } from "../store/useStore";
import { STRATEGY_LIBRARY, strategyMeta } from "../lib/strategies";
import { DEFAULT_PARAMS, DEFAULT_RISK } from "../lib/defaults";
import { Slider, Segmented, Pill } from "./ui";
import { classNames } from "../lib/format";
import type { Side, SizingModel, TrendFilter } from "../lib/types";

export default function SidebarManual() {
  const config = useStore((s) => s.config);
  const setKind = useStore((s) => s.setKind);
  const setParam = useStore((s) => s.setParam);
  const setRisk = useStore((s) => s.setRisk);
  const setConfig = useStore((s) => s.setConfig);
  const run = useStore((s) => s.run);
  const running = useStore((s) => s.running);
  const saveCurrent = useStore((s) => s.saveCurrent);

  const k = config.kind;
  const r = config.risk;
  const showMA = k === "sma_cross" || k === "ema_cross" || k === "macd";
  const showRSI = k === "rsi_reversion";
  const showBB = k === "bollinger";
  const showChannel = k === "breakout" || k === "donchian";
  const showST = k === "supertrend";
  const showStoch = k === "stochastic";
  const showKC = k === "keltner";
  const showADX = k === "adx_trend";

  const resetParams = () => setConfig({ params: { ...DEFAULT_PARAMS }, risk: { ...DEFAULT_RISK } });

  return (
    <div className="flex flex-col h-full">
      <div className="px-3.5 h-11 flex items-center gap-2 border-b border-line-soft shrink-0">
        <SlidersHorizontal size={14} className="text-accent" />
        <span className="text-[13px] font-semibold">Manual Builder</span>
        <Pill>traditional</Pill>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={saveCurrent} title="Save strategy" className="h-6 w-6 inline-flex items-center justify-center rounded-md text-ink-faint hover:text-ink hover:bg-bg-3 transition-colors">
            <Save size={13} />
          </button>
          <button onClick={resetParams} title="Reset parameters" className="h-6 w-6 inline-flex items-center justify-center rounded-md text-ink-faint hover:text-ink hover:bg-bg-3 transition-colors">
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-3.5 space-y-5">
        <Group label="Strategy">
          <div className="space-y-1.5">
            {STRATEGY_LIBRARY.map((s) => {
              const active = s.kind === config.kind;
              return (
                <button
                  key={s.kind}
                  onClick={() => setKind(s.kind)}
                  className={classNames(
                    "w-full text-left px-2.5 py-2 rounded-lg border transition-all",
                    active ? "bg-bg-3 border-accent/40 glow-ring" : "bg-bg-2 border-line hover:border-line-bright"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={classNames("text-[12.5px] font-semibold", active ? "text-ink" : "text-ink-dim")}>{s.label}</span>
                    <FamilyTag family={s.family} />
                  </div>
                  <p className="text-[10.5px] text-ink-faint mt-0.5 leading-snug">{s.blurb}</p>
                </button>
              );
            })}
          </div>
        </Group>

        <Group label="Direction">
          <Segmented<Side>
            value={config.side}
            onChange={(v) => setConfig({ side: v })}
            options={[
              { value: "long", label: "Long" },
              { value: "short", label: "Short" },
              { value: "both", label: "Both" },
            ]}
          />
        </Group>

        <Group label="Parameters">
          <div className="space-y-3">
            {showMA && (
              <>
                <Slider label="Fast period" value={config.params.fast} min={2} max={50} onChange={(v) => setParam("fast", v)} />
                <Slider label="Slow period" value={config.params.slow} min={5} max={200} onChange={(v) => setParam("slow", v)} />
                {k === "macd" && <Slider label="Signal period" value={config.params.signal} min={2} max={30} onChange={(v) => setParam("signal", v)} />}
              </>
            )}
            {showST && (
              <>
                <Slider label="ATR period" value={config.params.stAtrPeriod} min={4} max={30} onChange={(v) => setParam("stAtrPeriod", v)} />
                <Slider label="ATR multiplier" value={config.params.stMult} min={1} max={6} step={0.5} suffix="×" onChange={(v) => setParam("stMult", v)} />
              </>
            )}
            {showRSI && (
              <>
                <Slider label="RSI period" value={config.params.rsiPeriod} min={2} max={40} onChange={(v) => setParam("rsiPeriod", v)} />
                <Slider label="Buy below" value={config.params.rsiBuy} min={5} max={45} onChange={(v) => setParam("rsiBuy", v)} />
                <Slider label="Sell above" value={config.params.rsiSell} min={55} max={95} onChange={(v) => setParam("rsiSell", v)} />
              </>
            )}
            {showStoch && (
              <>
                <Slider label="Stoch period" value={config.params.stochPeriod} min={4} max={40} onChange={(v) => setParam("stochPeriod", v)} />
                <Slider label="Smoothing" value={config.params.stochSmooth} min={1} max={10} onChange={(v) => setParam("stochSmooth", v)} />
                <Slider label="Buy below" value={config.params.stochBuy} min={5} max={40} onChange={(v) => setParam("stochBuy", v)} />
                <Slider label="Sell above" value={config.params.stochSell} min={60} max={95} onChange={(v) => setParam("stochSell", v)} />
              </>
            )}
            {showBB && (
              <>
                <Slider label="BB period" value={config.params.bbPeriod} min={5} max={60} onChange={(v) => setParam("bbPeriod", v)} />
                <Slider label="Std dev (σ)" value={config.params.bbStd} min={1} max={4} step={0.1} suffix="σ" onChange={(v) => setParam("bbStd", v)} />
              </>
            )}
            {showKC && (
              <>
                <Slider label="KC period" value={config.params.kcPeriod} min={5} max={60} onChange={(v) => setParam("kcPeriod", v)} />
                <Slider label="ATR multiplier" value={config.params.kcMult} min={1} max={4} step={0.25} suffix="×" onChange={(v) => setParam("kcMult", v)} />
              </>
            )}
            {showADX && (
              <>
                <Slider label="ADX period" value={config.params.adxPeriod} min={5} max={40} onChange={(v) => setParam("adxPeriod", v)} />
                <Slider label="ADX threshold" value={config.params.adxThreshold} min={10} max={50} onChange={(v) => setParam("adxThreshold", v)} hint="Trend strength gate" />
              </>
            )}
            {showChannel && <Slider label="Channel lookback" value={config.params.channel} min={5} max={120} onChange={(v) => setParam("channel", v)} />}
          </div>
        </Group>

        {/* regime filter */}
        <Group label="Regime Filter" icon={<Target size={12} className="text-accent" />}>
          <Segmented<TrendFilter>
            size="sm"
            value={r.trendFilter}
            onChange={(v) => setRisk("trendFilter", v)}
            options={[
              { value: "none", label: "Off" },
              { value: "with", label: "With trend" },
              { value: "against", label: "Counter" },
            ]}
          />
          {r.trendFilter !== "none" && (
            <div className="mt-3">
              <Slider label="Trend MA period" value={r.trendMaPeriod} min={20} max={300} step={10} onChange={(v) => setRisk("trendMaPeriod", v)} hint="Only trade on the chosen side of this SMA" />
            </div>
          )}
        </Group>

        {/* sizing */}
        <Group label="Position Sizing" icon={<Gauge size={12} className="text-accent" />}>
          <Segmented<SizingModel>
            size="sm"
            value={r.sizingModel}
            onChange={(v) => setRisk("sizingModel", v)}
            options={[
              { value: "fixed", label: "Fixed %" },
              { value: "volTarget", label: "Vol-Target" },
              { value: "kelly", label: "Kelly" },
            ]}
          />
          <div className="space-y-3 mt-3">
            {r.sizingModel === "fixed" && (
              <Slider label="Position size" value={r.positionPct} min={5} max={100} step={5} suffix="%" onChange={(v) => setRisk("positionPct", v)} hint="Share of equity per trade" />
            )}
            {r.sizingModel === "volTarget" && (
              <Slider label="Risk per trade" value={r.riskPerTradePct} min={0.25} max={5} step={0.25} suffix="%" onChange={(v) => setRisk("riskPerTradePct", v)} hint="Equity risked to the stop distance" />
            )}
            {r.sizingModel === "kelly" && (
              <Slider label="Kelly fraction" value={r.kellyFraction} min={0.1} max={1} step={0.05} suffix="×" onChange={(v) => setRisk("kellyFraction", v)} hint="Fraction of full Kelly (½ is common)" />
            )}
            <Slider label="Leverage" value={r.leverage} min={1} max={10} step={1} suffix="x" onChange={(v) => setRisk("leverage", v)} />
          </div>
        </Group>

        {/* risk exits */}
        <Group label="Risk & Exits" icon={<Shield size={12} className="text-warn" />}>
          <div className="space-y-3">
            <Slider label="Stop loss" value={r.stopLossPct} min={0} max={25} step={0.5} suffix="%" onChange={(v) => setRisk("stopLossPct", v)} hint="0 = disabled" />
            <Slider label="Take profit" value={r.takeProfitPct} min={0} max={50} step={0.5} suffix="%" onChange={(v) => setRisk("takeProfitPct", v)} hint="0 = disabled" />
            <Slider label="ATR trailing stop" value={r.atrTrailMult} min={0} max={8} step={0.5} suffix="×" onChange={(v) => setRisk("atrTrailMult", v)} hint="0 = disabled · trails by N×ATR" />
            <Slider label="Max bars in trade" value={r.maxBars} min={0} max={120} step={2} onChange={(v) => setRisk("maxBars", v)} hint="0 = disabled (time stop)" />
          </div>
        </Group>

        <Group label="Costs">
          <div className="space-y-3">
            <Slider label="Fee (per side)" value={r.feeBps} min={0} max={50} step={1} suffix=" bps" onChange={(v) => setRisk("feeBps", v)} />
            <Slider label="Slippage" value={r.slippageBps} min={0} max={50} step={1} suffix=" bps" onChange={(v) => setRisk("slippageBps", v)} />
          </div>
        </Group>
      </div>

      <div className="p-3 border-t border-line-soft shrink-0">
        <button
          onClick={run}
          disabled={running}
          className="w-full h-9 rounded-lg bg-accent text-[#05122e] text-[13px] font-semibold flex items-center justify-center gap-2 hover:bg-accent-glow disabled:opacity-60 transition-colors shadow-glow"
        >
          <Play size={14} className="fill-current" />
          Run {strategyMeta(config.kind).label}
        </button>
      </div>
    </div>
  );
}

function Group({ label, children, icon }: { label: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        {icon}
        <p className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold">{label}</p>
      </div>
      {children}
    </div>
  );
}

function FamilyTag({ family }: { family: string }) {
  const tone = family === "Trend" || family === "Momentum" ? "accent" : family === "Breakout" ? "warn" : "pos";
  return <Pill tone={tone as any}>{family}</Pill>;
}
