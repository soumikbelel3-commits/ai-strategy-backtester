import { useMemo } from "react";
import type { MonthlyReturn } from "../lib/types";
import { classNames } from "../lib/format";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function color(v: number, maxAbs: number): string {
  if (maxAbs === 0) return "transparent";
  const t = Math.min(1, Math.abs(v) / maxAbs);
  const a = (0.15 + t * 0.6).toFixed(3);
  return v >= 0 ? `rgba(31,209,122,${a})` : `rgba(255,90,106,${a})`;
}

/** Calendar heatmap of monthly returns (years × months), with yearly totals. */
export default function MonthlyReturns({ monthly }: { monthly: MonthlyReturn[] }) {
  const { years, lookup, maxAbs, yearTotal } = useMemo(() => {
    const years = [...new Set(monthly.map((m) => m.year))].sort((a, b) => a - b);
    const lookup = new Map<string, number>();
    monthly.forEach((m) => lookup.set(`${m.year}-${m.month}`, m.returnPct));
    const maxAbs = Math.max(0.01, ...monthly.map((m) => Math.abs(m.returnPct)));
    const yearTotal = new Map<number, number>();
    years.forEach((y) => {
      const months = monthly.filter((m) => m.year === y);
      const compound = months.reduce((acc, m) => acc * (1 + m.returnPct / 100), 1);
      yearTotal.set(y, (compound - 1) * 100);
    });
    return { years, lookup, maxAbs, yearTotal };
  }, [monthly]);

  if (!monthly.length) return <div className="text-[11px] text-ink-faint">No monthly data</div>;

  return (
    <div className="overflow-x-auto scroll-thin">
      <table className="border-separate border-spacing-[2px]">
        <thead>
          <tr>
            <th className="w-9" />
            {MONTHS.map((m) => (
              <th key={m} className="w-9 text-[9px] font-medium text-ink-faint pb-0.5">{m}</th>
            ))}
            <th className="w-12 text-[9px] font-medium text-ink-faint pb-0.5 pl-1">Year</th>
          </tr>
        </thead>
        <tbody>
          {years.map((y) => (
            <tr key={y}>
              <td className="text-[9px] font-mono text-ink-faint text-right pr-1">{y}</td>
              {MONTHS.map((_, mi) => {
                const v = lookup.get(`${y}-${mi}`);
                return (
                  <td key={mi}>
                    <div
                      title={v !== undefined ? `${MONTHS[mi]} ${y}: ${v.toFixed(2)}%` : "—"}
                      className="w-9 h-7 rounded-[3px] flex items-center justify-center text-[8.5px] font-mono"
                      style={{ background: v !== undefined ? color(v, maxAbs) : "rgb(var(--bg-2))" }}
                    >
                      {v !== undefined ? `${v >= 0 ? "" : ""}${v.toFixed(0)}` : ""}
                    </div>
                  </td>
                );
              })}
              <td className="pl-1">
                {(() => {
                  const t = yearTotal.get(y) ?? 0;
                  return (
                    <div className={classNames("w-12 h-7 rounded-[3px] flex items-center justify-center text-[9px] font-mono font-semibold border", t >= 0 ? "text-pos border-pos/30" : "text-neg border-neg/30")}>
                      {t >= 0 ? "+" : ""}{t.toFixed(1)}
                    </div>
                  );
                })()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
