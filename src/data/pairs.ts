export type PackId =
  | "daily"
  | "tech-startups"
  | "pop-culture"
  | "science-history"
  | "unhinged-chaos";

export interface BridgePair {
  id: string;
  left: string;
  right: string;
  packId: PackId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  sampleGeniusAnswer: string;
  sampleGeniusWhy: string;
}

export interface BridgePack {
  id: PackId;
  code: string;
  name: string;
  tagline: string;
  locked: boolean;
  accentColor: string;
}

export const BRIDGE_PACKS: BridgePack[] = [
  {
    id: "daily",
    code: "DAY-01",
    name: "DAILY RUN",
    tagline: "5 escalating spans calibrated for lateral thinkers",
    locked: false,
    accentColor: "#00F59B",
  },
  {
    id: "tech-startups",
    code: "ARC-01",
    name: "TECH & STARTUPS",
    tagline: "Silicon Valley delusions, pings, and cloud physics",
    locked: true,
    accentColor: "#38BDF8",
  },
  {
    id: "pop-culture",
    code: "ARC-02",
    name: "POP CULTURE",
    tagline: "Internet lore, cinema collisions, and cultural brainrot",
    locked: true,
    accentColor: "#A855F7",
  },
  {
    id: "science-history",
    code: "ARC-03",
    name: "SCIENCE & HISTORY",
    tagline: "Deep time, cosmic irony, and accidental breakthroughs",
    locked: true,
    accentColor: "#FFB800",
  },
  {
    id: "unhinged-chaos",
    code: "ARC-04",
    name: "UNHINGED CHAOS",
    tagline: "Late-night conspiracies and absurd everyday rituals",
    locked: true,
    accentColor: "#FF4757",
  },
];

export const BRIDGE_PAIRS: BridgePair[] = [
  // =========================================================
  // DAILY RUN (5 Pairs — Escalating Difficulty 1 → 5)
  // =========================================================
  {
    id: "daily-1",
    left: "BANANA",
    right: "NASA",
    packId: "daily",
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
    difficulty: 5,
    sampleGeniusAnswer: "LIQUID VOLATILITY",
    sampleGeniusWhy:
      "Concentrated morning jolt fueling manic spikes and brutal crashes.",
  },

  // =========================================================
  // PACK 1: TECH & STARTUPS (5 Pairs)
  // =========================================================
  {
    id: "tech-1",
    left: "SLACK",
    right: "PANIC ATTACK",
    packId: "tech-startups",
    difficulty: 1,
    sampleGeniusAnswer: "KNOCK-BRUSH PING",
    sampleGeniusWhy:
      "A single notification chime triggering instant cortisol spikes after hours.",
  },
  {
    id: "tech-2",
    left: "NVIDIA",
    right: "GOLD RUSH",
    packId: "tech-startups",
    difficulty: 2,
    sampleGeniusAnswer: "SELLING SHOVELS",
    sampleGeniusWhy:
      "Making fortunes supplying hardware while prospectors gamble on claims.",
  },
  {
    id: "tech-3",
    left: "LINKEDIN",
    right: "ACTING SCHOOL",
    packId: "tech-startups",
    difficulty: 3,
    sampleGeniusAnswer: "HUMBLEBRAG MONOLOGUE",
    sampleGeniusWhy:
      "Performative vulnerability rehearsed purely to impress hiring managers watching.",
  },
  {
    id: "tech-4",
    left: "COOKIES",
    right: "SURVEILLANCE",
    packId: "tech-startups",
    difficulty: 4,
    sampleGeniusAnswer: "CONSENT CRUMBS",
    sampleGeniusWhy:
      "Harmless-sounding trackers quietly logging every digital hallway you visit.",
  },
  {
    id: "tech-5",
    left: "CLOUD",
    right: "WATER BILL",
    packId: "tech-startups",
    difficulty: 5,
    sampleGeniusAnswer: "EVAPORATIVE COOLING",
    sampleGeniusWhy:
      "Weightless digital data drinking millions of gallons in server farms.",
  },

  // =========================================================
  // PACK 2: POP CULTURE (5 Pairs)
  // =========================================================
  {
    id: "pop-1",
    left: "TAYLOR SWIFT",
    right: "JET FUEL",
    packId: "pop-culture",
    difficulty: 1,
    sampleGeniusAnswer: "CARBON ERA",
    sampleGeniusWhy:
      "Record-breaking stadium spectacle paired with thirteen-minute private runway hops.",
  },
  {
    id: "pop-2",
    left: "BARBIE",
    right: "OPPENHEIMER",
    packId: "pop-culture",
    difficulty: 2,
    sampleGeniusAnswer: "PLASTIC FALLOUT",
    sampleGeniusWhy:
      "Same-day cinema double feature fusing neon fantasy with atomic dread.",
  },
  {
    id: "pop-3",
    left: "NETFLIX",
    right: "SLEEP DEPRIVATION",
    packId: "pop-culture",
    difficulty: 3,
    sampleGeniusAnswer: "AUTOPLAY COUNTDOWN",
    sampleGeniusWhy:
      "Five-second cliffhanger timer engineered to hijack your REM cycle.",
  },
  {
    id: "pop-4",
    left: "CROCS",
    right: "SPORT MODE",
    packId: "pop-culture",
    difficulty: 4,
    sampleGeniusAnswer: "HEEL STRAP LOCK",
    sampleGeniusWhy:
      "One rubber flick turning chaotic loungewear into tactical footwear.",
  },
  {
    id: "pop-5",
    left: "RICKROLL",
    right: "TRUST ISSUES",
    packId: "pop-culture",
    difficulty: 5,
    sampleGeniusAnswer: "HYPERLINK AMBUSH",
    sampleGeniusWhy:
      "Clicking a promising URL only to suffer permanent musical betrayal.",
  },

  // =========================================================
  // PACK 3: SCIENCE & HISTORY (5 Pairs)
  // =========================================================
  {
    id: "sci-1",
    left: "APPLE",
    right: "GRAVITY",
    packId: "science-history",
    difficulty: 1,
    sampleGeniusAnswer: "ORCHARD EUREKA",
    sampleGeniusWhy:
      "One falling fruit unlocking the mathematics of planetary orbits.",
  },
  {
    id: "sci-2",
    left: "NAPOLEON",
    right: "ROSETTA STONE",
    packId: "science-history",
    difficulty: 2,
    sampleGeniusAnswer: "EGYPTIAN LOOT",
    sampleGeniusWhy:
      "Military expedition accidentally unearthing the cipher to ancient hieroglyphs.",
  },
  {
    id: "sci-3",
    left: "DINO",
    right: "GAS STATION",
    packId: "science-history",
    difficulty: 3,
    sampleGeniusAnswer: "FOSSIL REFILL",
    sampleGeniusWhy:
      "Prehistoric carbon compressed for eons, now sold by the gallon.",
  },
  {
    id: "sci-4",
    left: "CLEOPATRA",
    right: "IPHONE",
    packId: "science-history",
    difficulty: 4,
    sampleGeniusAnswer: "TIMELINE PROXIMITY",
    sampleGeniusWhy:
      "She lived closer to smartphones than to the Great Pyramids.",
  },
  {
    id: "sci-5",
    left: "MARS",
    right: "RUST",
    packId: "science-history",
    difficulty: 5,
    sampleGeniusAnswer: "IRON OXIDE",
    sampleGeniusWhy:
      "An entire planet slowly corroding into iconic crimson dust.",
  },

  // =========================================================
  // PACK 4: UNHINGED CHAOS (5 Pairs)
  // =========================================================
  {
    id: "chaos-1",
    left: "PIGEON",
    right: "GOVERNMENT",
    packId: "unhinged-chaos",
    difficulty: 1,
    sampleGeniusAnswer: "ROOFTOP DRONES",
    sampleGeniusWhy:
      "Suspiciously fearless surveillance units recharging quietly on power lines.",
  },
  {
    id: "chaos-2",
    left: "2 AM",
    right: "FRIDGE",
    packId: "unhinged-chaos",
    difficulty: 2,
    sampleGeniusAnswer: "SHREDDED CHEESE",
    sampleGeniusWhy:
      "Fluorescent midnight pilgrimage ending in fistfuls of cold dairy.",
  },
  {
    id: "chaos-3",
    left: "DENTIST",
    right: "SMALL TALK",
    packId: "unhinged-chaos",
    difficulty: 3,
    sampleGeniusAnswer: "CAPTIVE AUDIENCE",
    sampleGeniusWhy:
      "Asking open-ended life questions while holding steel hooks inside.",
  },
  {
    id: "chaos-4",
    left: "RECEIPT",
    right: "SCARF",
    packId: "unhinged-chaos",
    difficulty: 4,
    sampleGeniusAnswer: "PHARMACY RIBBON",
    sampleGeniusWhy:
      "Buying one pack of mints yields six feet of paper.",
  },
  {
    id: "chaos-5",
    left: "WIFI",
    right: "OXYGEN",
    packId: "unhinged-chaos",
    difficulty: 5,
    sampleGeniusAnswer: "MASLOW BASELINE",
    sampleGeniusWhy:
      "Invisible utility nobody notices until three seconds after vanishing.",
  },
];

export function getPairsByPack(packId: PackId): BridgePair[] {
  return BRIDGE_PAIRS.filter((pair) => pair.packId === packId);
}

export function getPackById(packId: string | null | undefined): BridgePack {
  const match = BRIDGE_PACKS.find((pack) => pack.id === packId);
  return match ?? BRIDGE_PACKS[0];
}
