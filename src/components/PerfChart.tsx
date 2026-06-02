import { useEffect, useRef } from "react";
import {
  createChart,
  ColorType,
  CrosshairMode,
  LineStyle,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useStore } from "../store/useStore";
import { chartChrome } from "../lib/theme";

interface Point {
  time: number;
  value: number;
}

/** Compact area chart used for equity & drawdown curves. */
export default function PerfChart({
  data,
  color,
  kind = "equity",
  baseline,
  overlay,
}: {
  data: Point[];
  color: string;
  kind?: "equity" | "drawdown";
  baseline?: number;
  overlay?: { data: Point[]; color: string };
}) {
  const theme = useStore((s) => s.theme);
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ch = chartChrome(theme);
    const chart = createChart(ref.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: ch.textFaint,
        fontFamily: "JetBrains Mono, monospace",
        fontSize: 9,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: ch.gridH },
      },
      crosshair: {
        mode: CrosshairMode.Magnet,
        vertLine: { color: ch.cross, width: 1, style: LineStyle.Dotted, labelBackgroundColor: ch.label },
        horzLine: { color: ch.cross, width: 1, style: LineStyle.Dotted, labelBackgroundColor: ch.label },
      },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.15, bottom: 0.1 } },
      timeScale: { borderVisible: false, timeVisible: false, secondsVisible: false },
      autoSize: true,
      handleScroll: false,
      handleScale: false,
    });
    chartRef.current = chart;

    const area = chart.addAreaSeries({
      lineColor: color,
      topColor: hexA(color, kind === "drawdown" ? 0.0 : 0.28),
      bottomColor: hexA(color, 0.0),
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      crosshairMarkerBorderColor: color,
      crosshairMarkerBackgroundColor: ch.markerBg,
    });
    area.setData(data.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));

    if (baseline !== undefined) {
      area.createPriceLine({
        price: baseline,
        color: ch.baseLine,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: false,
        title: "",
      });
    }

    if (overlay && overlay.data.length) {
      const line = chart.addLineSeries({
        color: overlay.color,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        priceLineVisible: false,
        lastValueVisible: true,
        crosshairMarkerVisible: false,
      });
      line.setData(overlay.data.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
    }

    chart.timeScale().fitContent();

    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, [data, color, kind, baseline, theme]);

  return <div ref={ref} className="absolute inset-0" />;
}

function hexA(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}
