import { useMemo } from "react";
import { classNames } from "../lib/format";

interface Marker {
  value: number;
  label: string;
  color: string;
}

/** Simple binned histogram with sign-aware coloring and optional markers. */
export default function Histogram({
  values,
  bins = 31,
  height = 150,
  unit = "%",
  markers = [],
}: {
  values: number[];
  bins?: number;
  height?: number;
  unit?: string;
  markers?: Marker[];
}) {
  const { counts, edges, max, min, maxCount } = useMemo(() => {
    if (!values.length) return { counts: [], edges: [], max: 0, min: 0, maxCount: 1 };
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const width = (max - min) / bins;
    const counts = new Array(bins).fill(0);
    for (const v of values) {
      let idx = Math.floor((v - min) / width);
      if (idx >= bins) idx = bins - 1;
      if (idx < 0) idx = 0;
      counts[idx]++;
    }
    const edges = Array.from({ length: bins + 1 }, (_, i) => min + i * width);
    return { counts, edges, max, min, maxCount: Math.max(...counts) };
  }, [values, bins]);

  if (!values.length) return <div className="text-[11px] text-ink-faint">No data</div>;

  const span = max - min;
  const pos = (v: number) => `${((v - min) / span) * 100}%`;

  return (
    <div>
      <div className="relative flex items-end gap-[1px]" style={{ height }}>
        {/* zero line */}
        {min < 0 && max > 0 && (
          <div className="absolute top-0 bottom-0 w-px bg-line-bright z-10" style={{ left: pos(0) }} />
        )}
        {markers.map((m, i) => (
          <div key={i} className="absolute top-0 bottom-0 z-20" style={{ left: pos(m.value) }}>
            <div className="w-px h-full" style={{ background: m.color, opacity: 0.7 }} />
            <div
              className="absolute -top-0.5 text-[8.5px] font-mono whitespace-nowrap px-1 rounded"
              style={{ color: m.color, transform: "translateX(-50%)" }}
            >
              {m.label}
            </div>
          </div>
        ))}
        {counts.map((c, i) => {
          const center = (edges[i] + edges[i + 1]) / 2;
          const h = maxCount ? (c / maxCount) * 100 : 0;
          return (
            <div
              key={i}
              title={`${edges[i].toFixed(1)}${unit} … ${edges[i + 1].toFixed(1)}${unit}: ${c}`}
              className={classNames(
                "flex-1 rounded-t-[2px] transition-all",
                center >= 0 ? "bg-pos/55 hover:bg-pos/80" : "bg-neg/55 hover:bg-neg/80"
              )}
              style={{ height: `${h}%`, minHeight: c > 0 ? 2 : 0 }}
            />
          );
        })}
      </div>
      <div className="flex justify-between mt-1.5 text-[9px] font-mono text-ink-faint">
        <span>{min.toFixed(1)}{unit}</span>
        <span>{((min + max) / 2).toFixed(1)}{unit}</span>
        <span>{max.toFixed(1)}{unit}</span>
      </div>
    </div>
  );
}
