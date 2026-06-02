import { useEffect, useState } from "react";
import {
  LineChart,
  FileCode2,
  Braces,
  Grid3x3,
  FastForward,
  Dices,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { useStore } from "./store/useStore";
import { Segmented } from "./components/ui";
import { classNames } from "./lib/format";
import type { CenterTab } from "./lib/types";
import TopBar from "./components/TopBar";
import IconRail from "./components/IconRail";
import SidebarAI from "./components/SidebarAI";
import SidebarManual from "./components/SidebarManual";
import SidebarDocs from "./components/SidebarDocs";
import SidebarMarketplace from "./components/SidebarMarketplace";
import SidebarSettings from "./components/SidebarSettings";
import ResizableSidebar from "./components/ResizableSidebar";
import ChartPanel from "./components/ChartPanel";
import CodePanel from "./components/CodePanel";
import ConfigPanel from "./components/ConfigPanel";
import OptimizePanel from "./components/OptimizePanel";
import WalkForwardPanel from "./components/WalkForwardPanel";
import MonteCarloPanel from "./components/MonteCarloPanel";
import ResultsPanel from "./components/ResultsPanel";
import StatusBar from "./components/StatusBar";
import CommandPalette from "./components/CommandPalette";

const CENTER_TABS: { value: CenterTab; label: string; icon: typeof LineChart }[] = [
  { value: "chart", label: "Chart", icon: LineChart },
  { value: "optimize", label: "Optimize", icon: Grid3x3 },
  { value: "walkforward", label: "Walk-Forward", icon: FastForward },
  { value: "montecarlo", label: "Monte Carlo", icon: Dices },
  { value: "code", label: "Code", icon: FileCode2 },
  { value: "config", label: "Config", icon: Braces },
];

const LS = { lw: "edgebuild.leftWidth", rw: "edgebuild.rightWidth" };
function readW(key: string, fallback: number) {
  if (typeof window === "undefined") return fallback;
  const v = parseInt(localStorage.getItem(key) || "", 10);
  return Number.isFinite(v) ? v : fallback;
}

export default function App() {
  const mode = useStore((s) => s.mode);
  const centerTab = useStore((s) => s.centerTab);
  const setCenterTab = useStore((s) => s.setCenterTab);
  const run = useStore((s) => s.run);
  const togglePalette = useStore((s) => s.togglePalette);

  const isResearch = centerTab === "optimize" || centerTab === "walkforward" || centerTab === "montecarlo";
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [leftWidth, setLeftWidth] = useState(() => readW(LS.lw, 300));
  const [rightWidth, setRightWidth] = useState(() => readW(LS.rw, 350));

  // auto-collapse the strategy sidebar on the wide research tabs (focus mode)
  useEffect(() => {
    setLeftCollapsed(isResearch);
  }, [isResearch]);

  useEffect(() => {
    localStorage.setItem(LS.lw, String(leftWidth));
  }, [leftWidth]);
  useEffect(() => {
    localStorage.setItem(LS.rw, String(rightWidth));
  }, [rightWidth]);

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        togglePalette();
      } else if (mod && e.key === "Enter") {
        e.preventDefault();
        run();
      } else if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setLeftCollapsed((c) => !c);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [run, togglePalette]);

  return (
    <div className="h-full w-full flex flex-col bg-bg-0 text-ink overflow-hidden">
      <TopBar />

      <div className="flex-1 flex min-h-0">
        <IconRail />

        {!leftCollapsed && (
          <ResizableSidebar side="left" width={leftWidth} setWidth={setLeftWidth} defaultWidth={300}>
            {mode === "ai" && <SidebarAI />}
            {mode === "manual" && <SidebarManual />}
            {mode === "docs" && <SidebarDocs />}
            {mode === "marketplace" && <SidebarMarketplace />}
            {mode === "settings" && <SidebarSettings />}
          </ResizableSidebar>
        )}

        <main className="flex-1 flex flex-col min-w-0 grid-bg">
          <div className="h-10 shrink-0 flex items-center justify-between px-2 border-b border-line bg-bg-1/60 gap-2 overflow-x-auto scroll-thin">
            <div className="flex items-center gap-2 shrink-0">
              <PanelToggle
                collapsed={leftCollapsed}
                onClick={() => setLeftCollapsed((c) => !c)}
                side="left"
                title={leftCollapsed ? "Show strategy panel (⌘B)" : "Hide strategy panel (⌘B)"}
              />
              <Segmented<CenterTab>
                size="sm"
                value={centerTab}
                onChange={setCenterTab}
                options={CENTER_TABS.map((t) => {
                  const Icon = t.icon;
                  return {
                    value: t.value,
                    label: (
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <Icon size={12} />
                        {t.label}
                      </span>
                    ),
                  };
                })}
              />
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden xl:flex items-center gap-3 text-[11px] font-mono text-ink-faint">
                <span>event-driven · no look-ahead</span>
                <span className="text-line">|</span>
                <span>costs modelled</span>
              </span>
              <PanelToggle
                collapsed={rightCollapsed}
                onClick={() => setRightCollapsed((c) => !c)}
                side="right"
                title={rightCollapsed ? "Show results panel" : "Hide results panel"}
              />
            </div>
          </div>

          <div className="flex-1 min-h-0">
            {centerTab === "chart" && <ChartPanel />}
            {centerTab === "optimize" && <OptimizePanel />}
            {centerTab === "walkforward" && <WalkForwardPanel />}
            {centerTab === "montecarlo" && <MonteCarloPanel />}
            {centerTab === "code" && <CodePanel />}
            {centerTab === "config" && <ConfigPanel />}
          </div>
        </main>

        {!rightCollapsed && (
          <ResizableSidebar side="right" width={rightWidth} setWidth={setRightWidth} defaultWidth={350}>
            <ResultsPanel />
          </ResizableSidebar>
        )}
      </div>

      <StatusBar />
      <CommandPalette />
    </div>
  );
}

function PanelToggle({
  collapsed,
  onClick,
  side,
  title,
}: {
  collapsed: boolean;
  onClick: () => void;
  side: "left" | "right";
  title: string;
}) {
  const Icon =
    side === "left"
      ? collapsed
        ? PanelLeftOpen
        : PanelLeftClose
      : collapsed
      ? PanelRightOpen
      : PanelRightClose;
  return (
    <button
      onClick={onClick}
      title={title}
      className={classNames(
        "h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-md border transition-colors",
        collapsed
          ? "text-accent bg-bg-3 border-line"
          : "text-ink-faint hover:text-ink hover:bg-bg-3 border-transparent hover:border-line"
      )}
    >
      <Icon size={15} />
    </button>
  );
}
