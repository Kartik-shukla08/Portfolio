export type ThemeName = "paper" | "night";

export interface EditorialPalette {
  paper: string;
  ink: string;
  inkSoft: string;
  muted: string;
  rule: string;
  ruleStrong: string;
  accent: string;
  teal: string;
  ochre: string;
}

export interface KartikSiteAPI {
  getPalette: () => EditorialPalette;
  getTheme: () => ThemeName;
  setTheme: (
    nextTheme: ThemeName,
    options?: { persist?: boolean; emit?: boolean }
  ) => ThemeName;
  toggleTheme: (event?: Event) => ThemeName;
  isLofiPlaying: () => boolean;
}

declare global {
  interface Window {
    KartikSite?: KartikSiteAPI;
    __kartikSiteBooted?: boolean;
    webkitAudioContext?: typeof AudioContext;
  }
}

export const FALLBACK_PALETTES: Record<ThemeName, EditorialPalette> = {
  paper: {
    paper: "#faf8f4",
    ink: "#1c1b19",
    inkSoft: "#3d3b36",
    muted: "#6c675e",
    rule: "#e4dfd5",
    ruleStrong: "#c8c0b2",
    accent: "#b84323",
    teal: "#1f6b73",
    ochre: "#a66a11",
  },
  night: {
    paper: "#161513",
    ink: "#ece7dc",
    inkSoft: "#c5bfb2",
    muted: "#8c867a",
    rule: "#2b2925",
    ruleStrong: "#433f39",
    accent: "#e07a5f",
    teal: "#63b4bd",
    ochre: "#d9a043",
  },
};

export function getActiveTheme(): ThemeName {
  return document.documentElement.dataset.theme === "night" ? "night" : "paper";
}

export function readLivePalette(): EditorialPalette {
  if (
    typeof window !== "undefined" &&
    window.KartikSite &&
    typeof window.KartikSite.getPalette === "function"
  ) {
    return window.KartikSite.getPalette();
  }

  const theme = getActiveTheme();
  const fb = FALLBACK_PALETTES[theme];
  const styles = window.getComputedStyle(document.documentElement);
  const read = (varName: string, fallback: string) => {
    const val = styles.getPropertyValue(varName).trim();
    return val || fallback;
  };

  return {
    paper: read("--paper", fb.paper),
    ink: read("--ink", fb.ink),
    inkSoft: read("--ink-soft", fb.inkSoft),
    muted: read("--muted", fb.muted),
    rule: read("--rule", fb.rule),
    ruleStrong: read("--rule-strong", fb.ruleStrong),
    accent: read("--accent", fb.accent),
    teal: read("--teal", fb.teal),
    ochre: read("--ochre", fb.ochre),
  };
}
