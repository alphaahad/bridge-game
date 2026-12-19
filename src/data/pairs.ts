import type { ThemeCategoryId } from "@/lib/themes";
import {
  getDailyDateLabel,
  getDailyPuzzleNumber,
  getDailySetForDay,
} from "@/data/dailySchedule";

export type PackId =
  | "daily"
  | "tech"
  | "pop"
  | "science"
  | "food"
  | "chaos"
  | "tech-startups"
  | "pop-culture"
  | "science-history"
  | "unhinged-chaos";

export interface BridgePair {
  id: string;
  left: string;
  right: string;
  packId: PackId;
  category: ThemeCategoryId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  sampleGeniusAnswer: string;
  sampleGeniusWhy: string;
}

export interface BridgePack {
  id: ThemeCategoryId;
  code: string;
  name: string;
  tagline: string;
  locked: boolean;
  accentColor: string;
  comboLabel: string;
}

export const BRIDGE_PACKS: BridgePack[] = [
  {
    id: "daily",
    code: "C01",
    name: "DAILY MIX",
    tagline: "Today's global board",
    locked: false,
    accentColor: "#FF2E93",
    comboLabel: "Today's global board",
  },
  {
    id: "tech",
    code: "C02",
    name: "TECH & AI",
    tagline: "Startups, bugs & doomscrolls",
    locked: true,
    accentColor: "#52C7D4",
    comboLabel: "Startups, bugs & doomscrolls",
  },
  {
    id: "pop",
    code: "C03",
    name: "POP CULTURE",
    tagline: "Movies, memes & plot twists",
    locked: true,
    accentColor: "#F4C95D",
    comboLabel: "Movies, memes & plot twists",
  },
  {
    id: "science",
    code: "C04",
    name: "SCIENCE & HISTORY",
    tagline: "Space, wars & weird facts",
    locked: true,
    accentColor: "#FFB800",
    comboLabel: "Space, wars & weird facts",
  },
  {
    id: "food",
    code: "C05",
    name: "FOOD & EVERYDAY",
    tagline: "Snacks, chores & 2 AM habits",
    locked: true,
    accentColor: "#D98552",
    comboLabel: "Snacks, chores & 2 AM habits",
  },
  {
    id: "chaos",
    code: "C06",
    name: "UNHINGED CHAOS",
    tagline: "Zero logic. Pure vibes.",
    locked: true,
    accentColor: "#99CC45",
    comboLabel: "Zero logic. Pure vibes.",
  },
];

/**
 * Hand-picked deterministic Daily Run powered by the 14-day rotating schedule
 * in src/data/dailySchedule.ts (strictly excludes reserved Home hero pairs).
 */
export const DAILY_RUN_PAIRS: BridgePair[] = getDailySetForDay(0);

export const BRIDGE_PAIRS: BridgePair[] = [...DAILY_RUN_PAIRS];

export function getTodayDateSeed(dayOffset = 0): string {
  return getDailyDateLabel(dayOffset);
}

export function getDailyPairs(dayOffset = 0): BridgePair[] {
  return getDailySetForDay(dayOffset);
}

export { getDailyPuzzleNumber };

export function normalizePackId(packId: string | null | undefined): ThemeCategoryId {
  switch (packId) {
    case "tech":
    case "tech-startups":
      return "tech";
    case "pop":
    case "pop-culture":
      return "pop";
    case "science":
    case "science-history":
      return "science";
    case "food":
      return "food";
    case "chaos":
    case "unhinged-chaos":
      return "chaos";
    default:
      return "daily";
  }
}

export function getPackById(packId: string | null | undefined): BridgePack {
  const normalized = normalizePackId(packId);
  return BRIDGE_PACKS.find((p) => p.id === normalized) ?? BRIDGE_PACKS[0];
}
