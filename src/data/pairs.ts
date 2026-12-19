import type { ThemeCategoryId } from "@/lib/themes";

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
    code: "CART-00",
    name: "DAILY MIX",
    tagline: "5 deterministic global spans every day",
    locked: false,
    accentColor: "#F4C95D",
    comboLabel: "124K+ Combos",
  },
  {
    id: "tech",
    code: "CART-01",
    name: "TECH & AI",
    tagline: "Silicon Valley delusions, GPUs & cloud physics",
    locked: true,
    accentColor: "#00F0FF",
    comboLabel: "124K+ Combos",
  },
  {
    id: "pop",
    code: "CART-02",
    name: "POP CULTURE",
    tagline: "Internet lore, cinema collisions & brainrot",
    locked: true,
    accentColor: "#FF2E93",
    comboLabel: "124K+ Combos",
  },
  {
    id: "science",
    code: "CART-03",
    name: "SCIENCE & HISTORY",
    tagline: "Deep time, cosmic irony & accidental breakthroughs",
    locked: true,
    accentColor: "#FFB800",
    comboLabel: "124K+ Combos",
  },
  {
    id: "food",
    code: "CART-04",
    name: "FOOD & EVERYDAY",
    tagline: "Espresso crashes, kitchen rituals & daily errands",
    locked: true,
    accentColor: "#FF7A2F",
    comboLabel: "124K+ Combos",
  },
  {
    id: "chaos",
    code: "CART-05",
    name: "UNHINGED CHAOS",
    tagline: "2 AM conspiracies & pure everyday absurdity",
    locked: true,
    accentColor: "#A3FF12",
    comboLabel: "124K+ Combos",
  },
];

/**
 * Hand-picked deterministic Daily Run (5 escalating spans with category theme tags
 * so the 16-bit arcade board dynamically shifts atmosphere per span!).
 */
export const DAILY_RUN_PAIRS: BridgePair[] = [
  {
    id: "daily-1",
    left: "BANANA",
    right: "NASA",
    packId: "daily",
    category: "science",
    difficulty: 1,
    sampleGeniusAnswer: "POTASSIUM-40",
    sampleGeniusWhy:
      "Radioactive banana isotope used to benchmark astronaut cosmic-ray exposure.",
  },
  {
    id: "daily-2",
    left: "MONA LISA",
    right: "BITCOIN",
    packId: "daily",
    category: "tech",
    difficulty: 2,
    sampleGeniusAnswer: "VERIFIED SCARCITY",
    sampleGeniusWhy:
      "Priceless only because everyone agrees one authentic original exists.",
  },
  {
    id: "daily-3",
    left: "SHARK",
    right: "TINDER",
    packId: "daily",
    category: "pop",
    difficulty: 3,
    sampleGeniusAnswer: "MOTION OR DEATH",
    sampleGeniusWhy:
      "Both lose oxygen the instant forward cruising momentum stops.",
  },
  {
    id: "daily-4",
    left: "IKEA",
    right: "LABYRINTH",
    packId: "daily",
    category: "chaos",
    difficulty: 4,
    sampleGeniusAnswer: "ONE-WAY FLOORPLAN",
    sampleGeniusWhy:
      "Winding engineered corridors forcing travelers past every showroom trap.",
  },
  {
    id: "daily-5",
    left: "ESPRESSO",
    right: "WALL STREET",
    packId: "daily",
    category: "food",
    difficulty: 5,
    sampleGeniusAnswer: "LIQUID VOLATILITY",
    sampleGeniusWhy:
      "Concentrated morning jolt fueling manic spikes and brutal crashes.",
  },
];

export const BRIDGE_PAIRS: BridgePair[] = [...DAILY_RUN_PAIRS];

export function getTodayDateSeed(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailyPairs(): BridgePair[] {
  // Deterministic global Daily Run keyed by today's date
  const dateSeed = getTodayDateSeed();
  return DAILY_RUN_PAIRS.map((p) => ({
    ...p,
    id: `${p.id}-${dateSeed}`,
  }));
}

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
