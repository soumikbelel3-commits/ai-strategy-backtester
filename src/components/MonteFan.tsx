import { useEffect, useRef } from "react";
import { createChart, ColorType, type IChartApi, type UTCTimestamp } from "lightweight-charts";
import { useStore } from "../store/useStore";
import { chartChrome } from "../lib/theme";

// Spaghetti / fan chart of Monte-Carlo equity paths (equity multiples vs trade #).
export default function MonteFan({ paths }: { paths: number[][] }) {
  const theme = useStore((s) => s.theme);
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!ref.current || !paths.length) return;
    const ch = chartChrome(theme);
    const chart = createChart(ref.current, {
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: ch.textFaint, fontFamily: "JetBrains Mono, monospace", fontSize: 9, attributionLogo: false },
      grid: { vertLines: { visible: false }, horzLines: { color: ch.gridH } },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.08 } },
      timeScale: { borderVisible: false, visible: false },
      crosshair: { horzLine: { visible: false }, vertLine: { visible: false } },
      handleScroll: false,
      handleScale: false,
      autoSize: true,
    });
    chartRef.current = chart;

    const len = paths[0].length;
    // per-step median across paths for the highlighted line
    const median: number[] = [];
    for (let i = 0; i < len; i++) {
      const col = paths.map((p) => p[i] ?? p[p.length - 1]).sort((a, b) => a - b);
      median.push(col[Math.floor(col.length / 2)]);
    }

    for (const p of paths) {
      const s = chart.addLineSeries({ color: "rgba(110,159,255,0.10)", lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      s.setData(p.map((v, i) => ({ time: (i + 1) as UTCTimestamp, value: v })));
    }
    const med = chart.addLineSeries({ color: "#8ab4ff", lineWidth: 2, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false });
    med.setData(median.map((v, i) => ({ time: (i + 1) as UTCTimestamp, value: v })));
    const base = chart.addLineSeries({ color: ch.baseLine, lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    base.setData(median.map((_, i) => ({ time: (i + 1) as UTCTimestamp, value: 1 })));

    chart.timeScale().fitContent();
    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, [paths, theme]);

  return <div ref={ref} className="absolute inset-0" />;
}
