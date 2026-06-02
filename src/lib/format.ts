import { getSymbolMeta } from "./data";

export function fmtPrice(value: number, symbol: string): string {
  const meta = getSymbolMeta(symbol);
  const decimals = value < 5 ? 4 : 2;
  return `${meta.tickPrefix}${value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function fmtPct(value: number, digits = 2, sign = true): string {
  const s = value >= 0 && sign ? "+" : "";
  return `${s}${value.toFixed(digits)}%`;
}

export function fmtNum(value: number, digits = 2): string {
  if (!isFinite(value)) return "∞";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtMoney(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function fmtDate(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });
}

export function fmtDateTime(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function classNames(...xs: (string | false | undefined | null)[]): string {
  return xs.filter(Boolean).join(" ");
}
