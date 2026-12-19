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
    tagline: "5 deterministic global rounds every day",
    locked: false,
    accentColor: "#FF2E93",
    comboLabel: "126K+ Pairs",
  },
  {
    id: "tech",
    code: "C02",
    name: "TECH & AI",
    tagline: "Silicon Valley delusions, GPUs & cloud physics",
    locked: true,
    accentColor: "#52C7D4",
    comboLabel: "126K+ Pairs",
  },
  {
    id: "pop",
    code: "C03",
    name: "POP CULTURE",
    tagline: "Internet lore, cinema collisions & brainrot",
    locked: true,
    accentColor: "#F4C95D",
    comboLabel: "126K+ Pairs",
  },
  {
    id: "science",
    code: "C04",
    name: "SCIENCE & HISTORY",
    tagline: "Deep time, cosmic irony & accidental breakthroughs",
    locked: true,
    accentColor: "#FFB800",
    comboLabel: "126K+ Pairs",
  },
  {
    id: "food",
    code: "C05",
    name: "FOOD & EVERYDAY",
    tagline: "Espresso crashes, kitchen rituals & daily errands",
    locked: true,
    accentColor: "#D98552",
    comboLabel: "126K+ Pairs",
  },
  {
    id: "chaos",
    code: "C06",
    name: "UNHINGED CHAOS",
    tagline: "2 AM conspiracies & pure everyday absurdity",
    locked: true,
    accentColor: "#99CC45",
    comboLabel: "126K+ Pairs",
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
