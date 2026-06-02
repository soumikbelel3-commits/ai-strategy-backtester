export type Theme = "dark" | "light";

const KEY = "edgebuild.theme.v1";

export function getInitialTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    if (t === "dark" || t === "light") return t;
  } catch {
    /* unavailable */
  }
  return "dark";
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  el.classList.remove("dark", "light");
  el.classList.add(theme);
  el.style.colorScheme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* unavailable */
  }
}

// Chart chrome colors (axes, grid, crosshair) per theme. Series colors stay
// semantic (green up / red down) in both themes.
export interface ChartChrome {
  text: string;
  textFaint: string;
  gridV: string;
  gridH: string;
  cross: string;
  label: string;
  border: string;
  markerBg: string;
  baseLine: string;
}

export function chartChrome(theme: Theme): ChartChrome {
  if (theme === "light") {
    return {
      text: "#525964",
      textFaint: "#6a7180",
      gridV: "rgba(15,23,42,0.05)",
      gridH: "rgba(15,23,42,0.06)",
      cross: "#b9bfca",
      label: "#e9edf1",
      border: "#dfe3e9",
      markerBg: "#ffffff",
      baseLine: "#c2c8d2",
    };
  }
  return {
    text: "#9a9aa6",
    textFaint: "#6a6a76",
    gridV: "rgba(255,255,255,0.03)",
    gridH: "rgba(255,255,255,0.04)",
    cross: "#33333d",
    label: "#1a1a1f",
    border: "#1d1d23",
    markerBg: "#0e0e11",
    baseLine: "#33333d",
  };
}
