import { useRef } from "react";
import { classNames } from "../lib/format";

// A fixed-side panel you can drag-resize from its inner edge.
// Double-click the handle to reset to the default width.
export default function ResizableSidebar({
  side,
  width,
  setWidth,
  defaultWidth,
  min = 248,
  max = 560,
  children,
}: {
  side: "left" | "right";
  width: number;
  setWidth: (w: number) => void;
  defaultWidth: number;
  min?: number;
  max?: number;
  children: React.ReactNode;
}) {
  const dragging = useRef(false);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    dragging.current = true;
    const startX = e.clientX;
    const startW = width;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const next = side === "left" ? startW + dx : startW - dx;
      setWidth(Math.max(min, Math.min(max, next)));
    };
    const onUp = () => {
      dragging.current = false;
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <aside
      style={{ width }}
      className={classNames(
        "relative shrink-0 bg-bg-1 flex flex-col min-h-0",
        side === "left" ? "border-r border-line" : "border-l border-line"
      )}
    >
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>

      {/* drag handle on the inner edge */}
      <div
        onPointerDown={onPointerDown}
        onDoubleClick={() => setWidth(defaultWidth)}
        title="Drag to resize · double-click to reset"
        className={classNames(
          "group absolute top-0 z-30 h-full w-[7px] cursor-col-resize flex justify-center",
          side === "left" ? "-right-[4px]" : "-left-[4px]"
        )}
      >
        <div className="h-full w-px bg-transparent group-hover:bg-accent/60 group-active:bg-accent transition-colors" />
      </div>
    </aside>
  );
}
