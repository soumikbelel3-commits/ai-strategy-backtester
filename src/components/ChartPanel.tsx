import { useEffect, useRef } from "react";
import {
  createChart,
  ColorType,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useStore } from "../store/useStore";
import { buildOverlays } from "../lib/strategies";
import { chartChrome } from "../lib/theme";

export default function ChartPanel() {
  const result = useStore((s) => s.result);
  const theme = useStore((s) => s.theme);
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const overlayRefs = useRef<ISeriesApi<"Line">[]>([]);

  // create chart (re-created on theme change)
  useEffect(() => {
    if (!containerRef.current) return;
    const c = chartChrome(theme);
    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: c.text,
        fontFamily: "JetBrains Mono, monospace",
        fontSize: 10,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: c.gridV },
        horzLines: { color: c.gridH },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: c.cross, width: 1, style: 2, labelBackgroundColor: c.label },
        horzLine: { color: c.cross, width: 1, style: 2, labelBackgroundColor: c.label },
      },
      rightPriceScale: { borderColor: c.border, scaleMargins: { top: 0.08, bottom: 0.08 } },
      timeScale: { borderColor: c.border, timeVisible: true, secondsVisible: false },
      handleScale: { axisPressedMouseMove: true },
      autoSize: true,
    });
    chartRef.current = chart;

    const candle = chart.addCandlestickSeries({
      upColor: "#1fd17a",
      downColor: "#ff5a6a",
      borderUpColor: "#1fd17a",
      borderDownColor: "#ff5a6a",
      wickUpColor: "#1aa862",
      wickDownColor: "#c44651",
    });
    candleRef.current = candle;

    return () => {
      chart.remove();
      chartRef.current = null;
      candleRef.current = null;
      overlayRefs.current = [];
    };
  }, [theme]);

  // push data when result changes
  useEffect(() => {
    const chart = chartRef.current;
    const candle = candleRef.current;
    if (!chart || !candle || !result) return;

    candle.setData(
      result.candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    // markers
    candle.setMarkers(
      result.markers.map((m) => ({
        time: m.time as UTCTimestamp,
        position: m.position,
        color: m.color,
        shape: m.shape,
        text: m.text,
      }))
    );

    // rebuild overlays
    overlayRefs.current.forEach((s) => chart.removeSeries(s));
    overlayRefs.current = [];
    const overlays = buildOverlays(result.candles, result.config);
    overlays.forEach((ov) => {
      const line = chart.addLineSeries({
        color: ov.color,
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      line.setData(ov.data.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
      overlayRefs.current.push(line);
    });

    chart.timeScale().fitContent();
  }, [result, theme]);

  return (
    <div className="relative h-full w-full">
      {result && <ChartLegend />}
      <div ref={containerRef} className="absolute inset-0" />
      {!result && (
        <div className="absolute inset-0 flex items-center justify-center text-ink-faint text-sm">
          Run a backtest to see the chart
        </div>
      )}
    </div>
  );
}

function ChartLegend() {
  const result = useStore((s) => s.result)!;
  const overlays = buildOverlays(result.candles, result.config);
  return (
    <div className="absolute top-2.5 left-3 z-10 flex items-center gap-3 text-[10.5px] font-mono pointer-events-none">
      <span className="text-ink font-semibold">{result.config.symbol}</span>
      <span className="text-ink-faint">· {result.config.timeframe} ·</span>
      <span className="text-ink-dim">{result.config.name}</span>
      {overlays.map((ov) => (
        <span key={ov.label} className="flex items-center gap-1 text-ink-dim">
          <span className="h-0.5 w-3 rounded" style={{ background: ov.color }} />
          {ov.label}
        </span>
      ))}
    </div>
  );
}
