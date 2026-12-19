export type SignalTier =
  | "BROKEN"
  | "SURFACE"
  | "SOLID"
  | "SHARP"
  | "DEEP_CUT"
  | "GENIUS";

export interface SignalTierConfig {
  tier: SignalTier;
  label: string;
  shortLabel: string;
  points: number;
  color: string;
  badgeTextColor: string;
  badgeBorderColor: string;
  cssVar: string;
  glow: string;
  bgTint: string;
  borderTint: string;
  hasBurst: boolean;
}

export const SIGNAL_TIERS: Record<SignalTier, SignalTierConfig> = {
  BROKEN: {
    tier: "BROKEN",
    label: "BROKEN",
    shortLabel: "BRK",
    points: 0,
    color: "#FF4757",
    badgeTextColor: "#FF4757",
    badgeBorderColor: "#FF4757",
    cssVar: "var(--signal-broken)",
    glow: "rgba(255, 71, 87, 0.45)",
    bgTint: "rgba(255, 71, 87, 0.14)",
    borderTint: "rgba(255, 71, 87, 0.6)",
    hasBurst: false,
  },
  SURFACE: {
    tier: "SURFACE",
    label: "SURFACE",
    shortLabel: "SRF",
    points: 15,
    color: "#94A3B8",
    badgeTextColor: "#CBD5E1",
    badgeBorderColor: "#94A3B8",
    cssVar: "var(--signal-surface)",
    glow: "rgba(148, 163, 184, 0.3)",
    bgTint: "rgba(148, 163, 184, 0.14)",
    borderTint: "rgba(148, 163, 184, 0.5)",
    hasBurst: false,
  },
  SOLID: {
    tier: "SOLID",
    label: "SOLID",
    shortLabel: "SLD",
    points: 40,
    color: "#38BDF8",
    badgeTextColor: "#38BDF8",
    badgeBorderColor: "#38BDF8",
    cssVar: "var(--signal-solid)",
    glow: "rgba(56, 189, 248, 0.4)",
    bgTint: "rgba(56, 189, 248, 0.14)",
    borderTint: "rgba(56, 189, 248, 0.55)",
    hasBurst: false,
  },
  SHARP: {
    tier: "SHARP",
    label: "SHARP",
    shortLabel: "SHP",
    points: 70,
    color: "#A855F7",
    badgeTextColor: "#E9D5FF",
    badgeBorderColor: "#E9D5FF",
    cssVar: "var(--signal-sharp)",
    glow: "rgba(168, 85, 247, 0.5)",
    bgTint: "rgba(168, 85, 247, 0.28)",
    borderTint: "#E9D5FF",
    hasBurst: false,
  },
  DEEP_CUT: {
    tier: "DEEP_CUT",
    label: "DEEP CUT",
    shortLabel: "DPC",
    points: 90,
    color: "#FFB800",
    badgeTextColor: "#FFB800",
    badgeBorderColor: "#FFB800",
    cssVar: "var(--signal-deep-cut)",
    glow: "rgba(255, 184, 0, 0.48)",
    bgTint: "rgba(255, 184, 0, 0.14)",
    borderTint: "rgba(255, 184, 0, 0.6)",
    hasBurst: true,
  },
  GENIUS: {
    tier: "GENIUS",
    label: "GENIUS",
    shortLabel: "GNS",
    points: 100,
    color: "#00F59B",
    badgeTextColor: "#00F59B",
    badgeBorderColor: "#00F59B",
    cssVar: "var(--signal-genius)",
    glow: "rgba(0, 245, 155, 0.5)",
    bgTint: "rgba(0, 245, 155, 0.14)",
    borderTint: "rgba(0, 245, 155, 0.6)",
    hasBurst: true,
  },
};

export const SIGNAL_TIER_ORDER: SignalTier[] = [
  "BROKEN",
  "SURFACE",
  "SOLID",
  "SHARP",
  "DEEP_CUT",
  "GENIUS",
];

export const SURFACE_COLORS = {
  plum: "#1A0B2E",
  panel: "#2B124C",
  well: "#130722",
  border: "#4D2480",
  white: "#F8F5FF",
  lavender: "#C4B5DC",
  muted: "#9B87BC",
  magenta: "#FF2E93",
} as const;
