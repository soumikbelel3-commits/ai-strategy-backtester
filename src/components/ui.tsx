import React from "react";
import { classNames } from "../lib/format";

// ── Small labelled number slider used in the manual builder / config ──────
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <label className="block group">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-medium text-ink-dim group-hover:text-ink transition-colors">
          {label}
        </span>
        <span className="text-[11px] font-mono text-ink tnum tabular-nums px-1.5 py-0.5 rounded bg-bg-3 border border-line">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
      {hint && <p className="mt-1 text-[10px] text-ink-faint">{hint}</p>}
    </label>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
}: {
  options: { value: T; label: React.ReactNode; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={classNames(
        "inline-flex items-center gap-0.5 rounded-lg bg-bg-3 border border-line p-0.5",
        size === "sm" ? "text-[11px]" : "text-xs"
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={classNames(
            "px-2.5 rounded-md font-medium transition-all",
            size === "sm" ? "py-1" : "py-1.5",
            value === o.value
              ? "bg-bg-1 text-ink shadow-[0_1px_2px_rgba(0,0,0,0.4)] border border-line-bright"
              : "text-ink-dim hover:text-ink border border-transparent"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Card({
  children,
  className,
  title,
  right,
}: {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div
      className={classNames(
        "rounded-xl bg-bg-1 border border-line shadow-panel",
        className
      )}
    >
      {title && (
        <div className="flex items-center justify-between px-3.5 h-9 border-b border-line-soft">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
            {title}
          </span>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "pos" | "neg" | "accent" | "warn";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-bg-3 text-ink-dim border-line",
    pos: "bg-pos/10 text-pos border-pos/25",
    neg: "bg-neg/10 text-neg border-neg/25",
    accent: "bg-accent/10 text-accent-glow border-accent/30",
    warn: "bg-warn/10 text-warn border-warn/25",
  };
  return (
    <span
      className={classNames(
        "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium border",
        tones[tone]
      )}
    >
      {children}
    </span>
  );
}

export function IconButton({
  children,
  onClick,
  title,
  active,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  title?: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={classNames(
        "h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors",
        active
          ? "bg-bg-3 text-ink border border-line"
          : "text-ink-dim hover:text-ink hover:bg-bg-3 border border-transparent",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Select<T extends string | number>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => {
        const raw = e.target.value;
        const opt = options.find((o) => String(o.value) === raw);
        if (opt) onChange(opt.value);
      }}
      className={classNames(
        "h-7 rounded-lg bg-bg-3 border border-line text-[11.5px] text-ink px-2 outline-none hover:border-line-bright focus:border-accent/50 transition-colors cursor-pointer",
        className
      )}
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)} className="bg-bg-2">
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded bg-bg-3 border border-line text-[10px] font-mono text-ink-dim">
      {children}
    </kbd>
  );
}
