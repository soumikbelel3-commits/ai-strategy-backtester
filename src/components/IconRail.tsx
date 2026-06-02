import { Sparkles, SlidersHorizontal, BookOpen, Boxes, Settings } from "lucide-react";
import { useStore } from "../store/useStore";
import { classNames } from "../lib/format";
import type { BuilderMode } from "../lib/types";

const top: { id: BuilderMode; icon: typeof Sparkles; label: string }[] = [
  { id: "ai", icon: Sparkles, label: "AI Copilot" },
  { id: "manual", icon: SlidersHorizontal, label: "Manual Builder" },
];

const tools: { id: BuilderMode; icon: typeof Sparkles; label: string }[] = [
  { id: "docs", icon: BookOpen, label: "Docs" },
  { id: "marketplace", icon: Boxes, label: "Marketplace" },
];

export default function IconRail() {
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);

  const Item = ({ it }: { it: { id: BuilderMode; icon: typeof Sparkles; label: string } }) => {
    const Icon = it.icon;
    const active = mode === it.id;
    return (
      <button
        title={it.label}
        onClick={() => setMode(it.id)}
        className={classNames(
          "relative h-9 w-9 rounded-lg flex items-center justify-center transition-colors group",
          active ? "text-accent" : "text-ink-faint hover:text-ink"
        )}
      >
        {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-accent" />}
        <span
          className={classNames(
            "h-9 w-9 rounded-lg flex items-center justify-center border transition-colors",
            active ? "bg-bg-3 border-line" : "border-transparent group-hover:bg-bg-2"
          )}
        >
          <Icon size={17} />
        </span>
      </button>
    );
  };

  return (
    <nav className="w-12 shrink-0 flex flex-col items-center py-2 gap-1 border-r border-line bg-bg-1">
      {top.map((it) => (
        <Item key={it.id} it={it} />
      ))}

      <div className="my-1 h-px w-5 bg-line" />

      {tools.map((it) => (
        <Item key={it.id} it={it} />
      ))}

      <div className="mt-auto">
        <Item it={{ id: "settings", icon: Settings, label: "Settings" }} />
      </div>
    </nav>
  );
}
