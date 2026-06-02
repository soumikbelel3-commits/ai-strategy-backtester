import { Settings, Sun, Moon, Trash2, RotateCcw, Activity } from "lucide-react";
import { useStore } from "../store/useStore";
import { SYMBOLS, TIMEFRAMES } from "../lib/data";
import { Segmented, Pill } from "./ui";
import { fmtPct, fmtDate, classNames } from "../lib/format";
import type { Theme } from "../lib/theme";
import type { Timeframe } from "../lib/types";

export default function SidebarSettings() {
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const saved = useStore((s) => s.saved);
  const removeSaved = useStore((s) => s.removeSaved);
  const config = useStore((s) => s.config);
  const setSymbol = useStore((s) => s.setSymbol);
  const setTimeframe = useStore((s) => s.setTimeframe);
  const run = useStore((s) => s.run);

  const resetLayout = () => {
    try {
      localStorage.removeItem("edgebuild.leftWidth");
      localStorage.removeItem("edgebuild.rightWidth");
    } catch {
      /* noop */
    }
    location.reload();
  };

  const clearSaved = () => saved.forEach((s) => removeSaved(s.id));

  return (
    <div className="flex flex-col h-full">
      <div className="px-3.5 h-11 flex items-center gap-2 border-b border-line-soft shrink-0">
        <Settings size={14} className="text-accent" />
        <span className="text-[13px] font-semibold">Settings</span>
      </div>

      <div className="flex-1 overflow-y-auto scroll-thin p-3.5 space-y-5">
        <Group label="Appearance">
          <Segmented<Theme>
            value={theme}
            onChange={(v) => {
              if (v !== theme) toggleTheme();
            }}
            options={[
              { value: "dark", label: <span className="flex items-center gap-1.5"><Moon size={12} /> Night</span> },
              { value: "light", label: <span className="flex items-center gap-1.5"><Sun size={12} /> Day</span> },
            ]}
          />
        </Group>

        <Group label="Default Market">
          <div className="space-y-2">
            <select
              value={config.symbol}
              onChange={(e) => { setSymbol(e.target.value); run(); }}
              className="w-full h-8 rounded-lg bg-bg-3 border border-line text-[12px] text-ink px-2 outline-none hover:border-line-bright transition-colors"
            >
              {SYMBOLS.map((s) => (
                <option key={s.symbol} value={s.symbol}>{s.symbol} · {s.name}</option>
              ))}
            </select>
            <Segmented<Timeframe>
              size="sm"
              value={config.timeframe}
              onChange={(v) => { setTimeframe(v); run(); }}
              options={TIMEFRAMES.map((t) => ({ value: t.id, label: t.label }))}
            />
          </div>
        </Group>

        <Group label={`Saved Strategies (${saved.length})`}>
          {saved.length === 0 ? (
            <p className="text-[11px] text-ink-faint">Nothing saved yet. Save from the manual builder or the workspace menu.</p>
          ) : (
            <div className="space-y-1.5">
              {saved.slice(0, 8).map((s) => (
                <div key={s.id} className="group flex items-center gap-2 px-2 py-1.5 rounded-lg bg-bg-2 border border-line">
                  <div className="flex-1 min-w-0">
                    <div className="text-[11.5px] text-ink truncate">{s.name}</div>
                    <div className="text-[9.5px] text-ink-faint font-mono flex gap-2">
                      <span>{s.config.symbol}</span>
                      <span className={s.returnPct >= 0 ? "text-pos" : "text-neg"}>{fmtPct(s.returnPct)}</span>
                      <span>{fmtDate(Math.floor(s.savedAt / 1000))}</span>
                    </div>
                  </div>
                  <button onClick={() => removeSaved(s.id)} className="h-6 w-6 inline-flex items-center justify-center rounded text-ink-faint hover:text-neg transition-colors">
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              {saved.length > 0 && (
                <button onClick={clearSaved} className="w-full h-7 rounded-lg border border-neg/30 text-neg text-[11px] hover:bg-neg/10 transition-colors">
                  Clear all saved
                </button>
              )}
            </div>
          )}
        </Group>

        <Group label="Layout">
          <button onClick={resetLayout} className="w-full h-8 rounded-lg bg-bg-2 border border-line text-[12px] text-ink-dim hover:text-ink hover:border-line-bright transition-colors flex items-center justify-center gap-1.5">
            <RotateCcw size={13} /> Reset panel sizes
          </button>
        </Group>

        <Group label="Engine">
          <div className="rounded-lg bg-bg-2 border border-line p-2.5 space-y-1.5 text-[11px] text-ink-dim font-mono">
            <Row label="version" value="v1.0" />
            <Row label="data" value="720 bars · synthetic" />
            <Row label="start equity" value="$10,000" />
            <Row label="markets" value={`${SYMBOLS.length}`} />
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-ink-faint">
            <Activity size={11} /> deterministic · seeded · repeatable
          </div>
        </Group>

        <Pill>EdgeBuild Playground · clone</Pill>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold mb-2">{label}</p>
      {children}
    </div>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-faint">{label}</span>
      <span className="text-ink-dim">{value}</span>
    </div>
  );
}
