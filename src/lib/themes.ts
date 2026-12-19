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
  well: string;
  border: string;
  accent: string;
  accentAlt: string;
  glow: string;
  tagline: string;
}

export const ARCADE_THEMES: Record<ThemeCategoryId, ArcadeTheme> = {
  daily: {
    id: "daily",
    code: "C01",
    label: "DAILY MIX",
    themeName: "CONSOLE GRAPHITE",
    bg: "#161513",
    panel: "#211F1C",
    well: "#191715",
    border: "#36322D",
    accent: "#E0AF4B",
    accentAlt: "#00E896",
    glow: "rgba(224, 175, 75, 0.08)",
    tagline: "Cross-category daily lateral mix",
  },
  tech: {
    id: "tech",
    code: "C02",
    label: "TECH & AI",
    themeName: "CRT MATRIX",
    bg: "#121A1D",
    panel: "#1B262B",
    well: "#141D21",
    border: "#2E414A",
    accent: "#52C7D4",
    accentAlt: "#38BDF8",
    glow: "rgba(82, 199, 212, 0.08)",
    tagline: "Silicon Valley, GPUs, algorithms & cyber-lore",
  },
  pop: {
    id: "pop",
    code: "C03",
    label: "POP CULTURE",
    themeName: "NEON ARCADE",
    bg: "#1A1322",
    panel: "#261C33",
    well: "#1D1626",
    border: "#403057",
    accent: "#D95F97",
    accentAlt: "#A855F7",
    glow: "rgba(217, 95, 151, 0.08)",
    tagline: "Cinema, music icons, memes & internet brainrot",
  },
  science: {
    id: "science",
    code: "C04",
    label: "SCIENCE & HISTORY",
    themeName: "ROYAL OBSERVATORY",
    bg: "#121622",
    panel: "#1C2233",
    well: "#151A26",
    border: "#313B57",
    accent: "#E0AF4B",
    accentAlt: "#38BDF8",
    glow: "rgba(224, 175, 75, 0.08)",
    tagline: "Deep time, physics, empires & cosmic irony",
  },
  food: {
    id: "food",
    code: "C05",
    label: "FOOD & EVERYDAY",
    themeName: "DINER RETRO",
    bg: "#1D1713",
    panel: "#2A211C",
    well: "#201915",
    border: "#473930",
    accent: "#D98552",
    accentAlt: "#E0AF4B",
    glow: "rgba(217, 133, 82, 0.08)",
    tagline: "Kitchen rituals, errands, caffeine & daily life",
  },
  chaos: {
    id: "chaos",
    code: "C06",
    label: "UNHINGED CHAOS",
    themeName: "GLITCH CRIMSON",
    bg: "#1D1316",
    panel: "#2B1C21",
    well: "#211519",
    border: "#4A3038",
    accent: "#99CC45",
    accentAlt: "#FF4D5E",
    glow: "rgba(153, 204, 69, 0.08)",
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
    "--theme-well": t.well,
    "--theme-border": t.border,
    "--theme-accent": t.accent,
    "--theme-accent-alt": t.accentAlt,
    "--theme-glow": t.glow,
  } as React.CSSProperties;
}
