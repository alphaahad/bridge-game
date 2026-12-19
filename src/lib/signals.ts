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
    color: "#FF4D5E",
    cssVar: "var(--signal-broken)",
    glow: "rgba(255, 77, 94, 0.42)",
    bgTint: "rgba(255, 77, 94, 0.12)",
    borderTint: "rgba(255, 77, 94, 0.55)",
    hasBurst: false,
  },
  SURFACE: {
    tier: "SURFACE",
    label: "SURFACE",
    shortLabel: "SRF",
    points: 15,
    color: "#94A3B8",
    cssVar: "var(--signal-surface)",
    glow: "rgba(148, 163, 184, 0.3)",
    bgTint: "rgba(148, 163, 184, 0.12)",
    borderTint: "rgba(148, 163, 184, 0.45)",
    hasBurst: false,
  },
  SOLID: {
    tier: "SOLID",
    label: "SOLID",
    shortLabel: "SLD",
    points: 40,
    color: "#38BDF8",
    cssVar: "var(--signal-solid)",
    glow: "rgba(56, 189, 248, 0.38)",
    bgTint: "rgba(56, 189, 248, 0.12)",
    borderTint: "rgba(56, 189, 248, 0.5)",
    hasBurst: false,
  },
  SHARP: {
    tier: "SHARP",
    label: "SHARP",
    shortLabel: "SHP",
    points: 70,
    color: "#A855F7",
    cssVar: "var(--signal-sharp)",
    glow: "rgba(168, 85, 247, 0.42)",
    bgTint: "rgba(168, 85, 247, 0.13)",
    borderTint: "rgba(168, 85, 247, 0.55)",
    hasBurst: false,
  },
  DEEP_CUT: {
    tier: "DEEP_CUT",
    label: "DEEP CUT",
    shortLabel: "DPC",
    points: 90,
    color: "#F5B73B",
    cssVar: "var(--signal-deep-cut)",
    glow: "rgba(245, 183, 59, 0.46)",
    bgTint: "rgba(245, 183, 59, 0.13)",
    borderTint: "rgba(245, 183, 59, 0.58)",
    hasBurst: true,
  },
  GENIUS: {
    tier: "GENIUS",
    label: "GENIUS",
    shortLabel: "GNS",
    points: 100,
    color: "#00E896",
    cssVar: "var(--signal-genius)",
    glow: "rgba(0, 232, 150, 0.48)",
    bgTint: "rgba(0, 232, 150, 0.13)",
    borderTint: "rgba(0, 232, 150, 0.58)",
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
  charcoal: "#161513",
  stone: "#211F1C",
  well: "#191715",
  border: "#36322D",
  bone: "#F2EDE4",
  pewter: "#9C968C",
  dim: "#6E6961",
  brass: "#E0AF4B",
} as const;
