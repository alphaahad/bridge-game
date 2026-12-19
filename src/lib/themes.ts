export type ThemeCategoryId =
  | "daily"
  | "tech"
  | "pop"
  | "science"
  | "food"
  | "chaos";

export interface ArcadeTheme {
  id: ThemeCategoryId;
  code: string;
  label: string;
  themeName: string;
  bg: string;
  panel: string;
  border: string;
  accent: string;
  accentAlt: string;
  glow: string;
  tagline: string;
}

export const ARCADE_THEMES: Record<ThemeCategoryId, ArcadeTheme> = {
  daily: {
    id: "daily",
    code: "CART-00",
    label: "DAILY MIX",
    themeName: "EMERALD VAULT",
    bg: "#0A221B",
    panel: "#13382C",
    border: "#255C49",
    accent: "#F4C95D",
    accentAlt: "#00F59B",
    glow: "rgba(244, 201, 93, 0.35)",
    tagline: "Cross-category daily lateral vault",
  },
  tech: {
    id: "tech",
    code: "CART-01",
    label: "TECH & AI",
    themeName: "CRT MATRIX",
    bg: "#09191F",
    panel: "#102B36",
    border: "#1E4E61",
    accent: "#00F0FF",
    accentAlt: "#38BDF8",
    glow: "rgba(0, 240, 255, 0.35)",
    tagline: "Silicon Valley, GPUs, algorithms & cyber-lore",
  },
  pop: {
    id: "pop",
    code: "CART-02",
    label: "POP CULTURE",
    themeName: "NEON ARCADE",
    bg: "#1A0B2E",
    panel: "#2B124C",
    border: "#4C2382",
    accent: "#FF2E93",
    accentAlt: "#A855F7",
    glow: "rgba(255, 46, 147, 0.38)",
    tagline: "Cinema, music icons, memes & internet brainrot",
  },
  science: {
    id: "science",
    code: "CART-03",
    label: "SCIENCE & HISTORY",
    themeName: "ROYAL OBSERVATORY",
    bg: "#0B132B",
    panel: "#1C2541",
    border: "#344473",
    accent: "#FFB800",
    accentAlt: "#38BDF8",
    glow: "rgba(255, 184, 0, 0.36)",
    tagline: "Deep time, physics, empires & cosmic irony",
  },
  food: {
    id: "food",
    code: "CART-04",
    label: "FOOD & EVERYDAY",
    themeName: "DINER RETRO",
    bg: "#1F140E",
    panel: "#332118",
    border: "#5E3D2C",
    accent: "#FF7A2F",
    accentAlt: "#F4C95D",
    glow: "rgba(255, 122, 47, 0.38)",
    tagline: "Kitchen rituals, errands, caffeine & daily life",
  },
  chaos: {
    id: "chaos",
    code: "CART-05",
    label: "UNHINGED CHAOS",
    themeName: "GLITCH CRIMSON",
    bg: "#1C0A10",
    panel: "#33121D",
    border: "#632439",
    accent: "#A3FF12",
    accentAlt: "#FF3B5C",
    glow: "rgba(163, 255, 18, 0.35)",
    tagline: "2 AM thoughts, conspiracies & pure absurdity",
  },
};

export const ARCADE_THEME_LIST: ArcadeTheme[] = [
  ARCADE_THEMES.daily,
  ARCADE_THEMES.tech,
  ARCADE_THEMES.pop,
  ARCADE_THEMES.science,
  ARCADE_THEMES.food,
  ARCADE_THEMES.chaos,
];

export function getThemeCssVars(themeId: ThemeCategoryId): React.CSSProperties {
  const t = ARCADE_THEMES[themeId] ?? ARCADE_THEMES.daily;
  return {
    "--theme-bg": t.bg,
    "--theme-panel": t.panel,
    "--theme-border": t.border,
    "--theme-accent": t.accent,
    "--theme-accent-alt": t.accentAlt,
    "--theme-glow": t.glow,
  } as React.CSSProperties;
}
