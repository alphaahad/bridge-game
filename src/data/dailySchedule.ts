import type { BridgePair } from "@/data/pairs";
import { RESERVED_HOME_PAIR_IDS } from "@/components/hero/spritePairs";
import type { ThemeCategoryId } from "@/lib/themes";

export interface DailyPairSeed {
  slug: string;
  left: string;
  right: string;
  category: ThemeCategoryId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  sampleGeniusAnswer: string;
  sampleGeniusWhy: string;
}

/**
 * 14 distinct curated 5-round Daily Runs (70 unique pairs).
 * - Escalating difficulty 1 -> 5 within every day
 * - Zero duplicate concepts inside any single day
 * - Strictly excludes all RESERVED_HOME_PAIR_IDS (banana-nasa, duck-coding, pigeon-fbi, ghost-wifi)
 */
export const DAILY_SETS: DailyPairSeed[][] = [
  // DAY SET 01
  [
    {
      slug: "mona-lisa-bitcoin",
      left: "MONA LISA",
      right: "BITCOIN",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "VERIFIED SCARCITY",
      sampleGeniusWhy: "Priceless only because everyone agrees one authentic original exists.",
    },
    {
      slug: "shark-tinder",
      left: "SHARK",
      right: "TINDER",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "MOTION OR DEATH",
      sampleGeniusWhy: "Both lose momentum the instant forward cruising stops.",
    },
    {
      slug: "ikea-labyrinth",
      left: "IKEA",
      right: "LABYRINTH",
      category: "chaos",
      difficulty: 3,
      sampleGeniusAnswer: "ONE-WAY FLOORPLAN",
      sampleGeniusWhy: "Winding corridors forcing travelers past every showroom trap.",
    },
    {
      slug: "espresso-wall-street",
      left: "ESPRESSO",
      right: "WALL STREET",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "LIQUID VOLATILITY",
      sampleGeniusWhy: "Concentrated morning jolt fueling manic spikes and brutal crashes.",
    },
    {
      slug: "cleopatra-iphone",
      left: "CLEOPATRA",
      right: "IPHONE",
      category: "science",
      difficulty: 5,
      sampleGeniusAnswer: "TIMELINE ILLUSION",
      sampleGeniusWhy: "Cleopatra lived closer in time to the iPhone than the pyramids.",
    },
  ],

  // DAY SET 02
  [
    {
      slug: "netflix-insomnia",
      left: "NETFLIX",
      right: "INSOMNIA",
      category: "pop",
      difficulty: 1,
      sampleGeniusAnswer: "AUTOPLAY TRAP",
      sampleGeniusWhy: "A five-second countdown that quietly steals three hours of sleep.",
    },
    {
      slug: "nvidia-gold-rush",
      left: "NVIDIA",
      right: "GOLD RUSH",
      category: "tech",
      difficulty: 2,
      sampleGeniusAnswer: "SELLING SHOVELS",
      sampleGeniusWhy: "The surest fortune goes to whoever sells tools to prospectors.",
    },
    {
      slug: "dinosaur-gas-station",
      left: "DINOSAUR",
      right: "GAS STATION",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "ANCIENT HYDROCARBONS",
      sampleGeniusWhy: "Prehistoric biomass compressed into fuel pumped by the gallon.",
    },
    {
      slug: "sourdough-tamagotchi",
      left: "SOURDOUGH",
      right: "TAMAGOTCHI",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "DAILY FEEDING",
      sampleGeniusWhy: "Neglect either living culture for two days and it dies.",
    },
    {
      slug: "receipt-scarf",
      left: "RECEIPT",
      right: "SCARF",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "CVS LENGTH",
      sampleGeniusWhy: "Buying one pack of gum produces six feet of thermal paper.",
    },
  ],

  // DAY SET 03
  [
    {
      slug: "slack-panic-attack",
      left: "SLACK",
      right: "PANIC ATTACK",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "PHANTOM PING",
      sampleGeniusWhy: "One sharp knock-brush notification spikes cortisol instantly.",
    },
    {
      slug: "crocs-sports-car",
      left: "CROCS",
      right: "SPORTS CAR",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "SPORT MODE",
      sampleGeniusWhy: "Flip one heel strap back and suddenly you mean business.",
    },
    {
      slug: "mars-bicycle",
      left: "MARS",
      right: "BICYCLE",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "IRON OXIDE",
      sampleGeniusWhy: "Leave iron exposed long enough and both turn rusty red.",
    },
    {
      slug: "avocado-stock-market",
      left: "AVOCADO",
      right: "STOCK MARKET",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "TIMING THE PEAK",
      sampleGeniusWhy: "Too early is rock-hard; wait one hour too long and it crashes.",
    },
    {
      slug: "dentist-small-talk",
      left: "DENTIST",
      right: "SMALL TALK",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "ONE-SIDED INTERROGATION",
      sampleGeniusWhy: "Asking life questions while someone's mouth is full of suction.",
    },
  ],

  // DAY SET 04
  [
    {
      slug: "linkedin-theater",
      left: "LINKEDIN",
      right: "THEATER",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "HUMBLEBRAG MONOLOGUE",
      sampleGeniusWhy: "Everyone performs dramatic lessons learned from mundane errands.",
    },
    {
      slug: "rickroll-trust-issues",
      left: "RICKROLL",
      right: "TRUST ISSUES",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "SUSPICIOUS HYPERLINK",
      sampleGeniusWhy: "One disguised URL teaches a generation to inspect every link.",
    },
    {
      slug: "titanic-hubris",
      left: "TITANIC",
      right: "HUBRIS",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "UNSINKABLE CLAIM",
      sampleGeniusWhy: "Calling a vessel invincible practically invites an iceberg.",
    },
    {
      slug: "microwave-timezone",
      left: "MICROWAVE",
      right: "TIMEZONE",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "WRONG CLOCK",
      sampleGeniusWhy: "Nobody remembers to adjust it after daylight saving shifts.",
    },
    {
      slug: "2am-fridge",
      left: "2 AM",
      right: "FRIDGE",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "LOWERING STANDARDS",
      sampleGeniusWhy: "Reopening the same glowing door expecting new snacks to spawn.",
    },
  ],

  // DAY SET 05
  [
    {
      slug: "cookies-surveillance",
      left: "COOKIES",
      right: "SURVEILLANCE",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "CONSENT BANNER",
      sampleGeniusWhy: "Tiny trackers that follow you across the web after one click.",
    },
    {
      slug: "barbie-oppenheimer",
      left: "BARBIE",
      right: "OPPENHEIMER",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "DOUBLE FEATURE",
      sampleGeniusWhy: "Opposite aesthetics colliding on one historic summer weekend.",
    },
    {
      slug: "apple-gravity",
      left: "APPLE",
      right: "GRAVITY",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "NEWTON'S ORCHARD",
      sampleGeniusWhy: "One falling piece of fruit became physics' most famous legend.",
    },
    {
      slug: "ramen-college",
      left: "RAMEN",
      right: "COLLEGE",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "SODIUM SURVIVAL",
      sampleGeniusWhy: "Three-minute boiling calories keeping broke students upright.",
    },
    {
      slug: "printer-fear",
      left: "PRINTER",
      right: "FEAR",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "SENSES URGENCY",
      sampleGeniusWhy: "Hardware that only jams five minutes before your deadline.",
    },
  ],

  // DAY SET 06
  [
    {
      slug: "cloud-water-bill",
      left: "THE CLOUD",
      right: "WATER BILL",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "DATACENTER COOLING",
      sampleGeniusWhy: "Virtual servers still drink millions of real gallons to stay cool.",
    },
    {
      slug: "taylor-swift-jet-fuel",
      left: "TAYLOR SWIFT",
      right: "JET FUEL",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "FLIGHT TRACKER",
      sampleGeniusWhy: "Tour logistics scrutinized down to every 13-minute hop.",
    },
    {
      slug: "napoleon-rosetta-stone",
      left: "NAPOLEON",
      right: "ROSETTA STONE",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "EGYPTIAN CAMPAIGN",
      sampleGeniusWhy: "French soldiers unearthed the key to decoding hieroglyphs.",
    },
    {
      slug: "pizza-geometry",
      left: "PIZZA",
      right: "GEOMETRY",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "CIRCLE IN SQUARE",
      sampleGeniusWhy: "Round food packed in a square box and eaten in triangles.",
    },
    {
      slug: "elevator-silence",
      left: "ELEVATOR",
      right: "SILENCE",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "CEILING INSPECTION",
      sampleGeniusWhy: "Strangers suddenly fascinated by floor numbers for thirty seconds.",
    },
  ],

  // DAY SET 07
  [
    {
      slug: "captcha-existentialism",
      left: "CAPTCHA",
      right: "EXISTENTIALISM",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "PROVE HUMANITY",
      sampleGeniusWhy: "A robot demanding you identify crosswalks to confirm you have a soul.",
    },
    {
      slug: "mario-kart-friendship",
      left: "MARIO KART",
      right: "FRIENDSHIP",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "BLUE SHELL",
      sampleGeniusWhy: "One winged projectile on lap three ends lifelong alliances.",
    },
    {
      slug: "volcano-pompeii",
      left: "VOLCANO",
      right: "TIME CAPSULE",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "ASH PRESERVATION",
      sampleGeniusWhy: "Volcanic burial froze Pompeii's loaves and streets intact.",
    },
    {
      slug: "croissant-origami",
      left: "CROISSANT",
      right: "ORIGAMI",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "LAMINATED FOLDS",
      sampleGeniusWhy: "Precision folding turns flat butter and dough into crisp layers.",
    },
    {
      slug: "usb-quantum",
      left: "USB PLUG",
      right: "QUANTUM PHYSICS",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "THREE FLIPS",
      sampleGeniusWhy: "A two-sided connector somehow requiring three attempts to fit.",
    },
  ],

  // DAY SET 08
  [
    {
      slug: "algorithm-casino",
      left: "ALGORITHM",
      right: "CASINO",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "VARIABLE REWARD",
      sampleGeniusWhy: "Pull-to-refresh mimics a slot machine lever for dopamine.",
    },
    {
      slug: "karaoke-courage",
      left: "KARAOKE",
      right: "COURAGE",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "BOHEMIAN RHAPSODY",
      sampleGeniusWhy: "Two drinks convince anyone they can hit operatic high notes.",
    },
    {
      slug: "octopus-alien",
      left: "OCTOPUS",
      right: "ALIEN",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "THREE HEARTS",
      sampleGeniusWhy: "Blue blood, distributed brains, and instant camouflage feel extraterrestrial.",
    },
    {
      slug: "popcorn-cinema",
      left: "POPCORN",
      right: "INFLATION",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "THEATER MARKUP",
      sampleGeniusWhy: "Ten cents of kernels somehow priced like a steak dinner.",
    },
    {
      slug: "alarm-snooze",
      left: "ALARM CLOCK",
      right: "DENIAL",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "NINE MORE MINUTES",
      sampleGeniusWhy: "Negotiating with math every morning like time will soften.",
    },
  ],

  // DAY SET 09
  [
    {
      slug: "password-amnesia",
      left: "PASSWORD",
      right: "AMNESIA",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "RESET LOOP",
      sampleGeniusWhy: "Forgotten instantly, yet rejected as already used when changed.",
    },
    {
      slug: "vinyl-nostalgia",
      left: "VINYL RECORD",
      right: "CAMPFIRE",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "WARM CRACKLE",
      sampleGeniusWhy: "Imperfect static pops that humans find deeply comforting.",
    },
    {
      slug: "compass-migratory-bird",
      left: "COMPASS",
      right: "ROBIN",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "MAGNETIC NORTH",
      sampleGeniusWhy: "Both sense Earth's geomagnetic field to navigate thousands of miles.",
    },
    {
      slug: "chili-endorphins",
      left: "CHILI PEPPER",
      right: "ROLLERCOASTER",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "SAFE DANGER",
      sampleGeniusWhy: "Tricking pain receptors into releasing a euphoric adrenaline rush.",
    },
    {
      slug: "laundry-chair",
      left: "LAUNDRY",
      right: "BEDROOM CHAIR",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "PURGATORY PILE",
      sampleGeniusWhy: "Too clean for the hamper, too worn for the closet.",
    },
  ],

  // DAY SET 10
  [
    {
      slug: "spreadsheet-empire",
      left: "EXCEL",
      right: "GLOBAL ECONOMY",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "LOAD-BEARING FORMULA",
      sampleGeniusWhy: "Trillions in finance quietly resting on one fragile cell reference.",
    },
    {
      slug: "sitcom-couch",
      left: "SITCOM",
      right: "REAL ESTATE",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "IMPOSSIBLE APARTMENT",
      sampleGeniusWhy: "A part-time barista somehow renting a palace in Manhattan.",
    },
    {
      slug: "honey-pyramid",
      left: "HONEY",
      right: "PYRAMID",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "ZERO EXPIRATION",
      sampleGeniusWhy: "Sealed Egyptian tomb honey stays edible after 3,000 years.",
    },
    {
      slug: "sushi-belt",
      left: "SUSHI",
      right: "BAGGAGE CLAIM",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "CONVEYOR CAROUSEL",
      sampleGeniusWhy: "Staring intently at a moving belt waiting for yours to pass.",
    },
    {
      slug: "group-chat-diplomacy",
      left: "GROUP CHAT",
      right: "UNITED NATIONS",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "UNRESOLVED DINNER",
      sampleGeniusWhy: "Forty messages exchanged without agreeing on a single time or place.",
    },
  ],

  // DAY SET 11
  [
    {
      slug: "dark-mode-vampire",
      left: "DARK MODE",
      right: "SUNGLASSES",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "RETINA SHIELD",
      sampleGeniusWhy: "Protecting nocturnal eyes from blinding white glare.",
    },
    {
      slug: "spoiler-minefield",
      left: "FINALE SPOILER",
      right: "MINEFIELD",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "MUTED KEYWORDS",
      sampleGeniusWhy: "One careless scroll detonates a week of careful avoidance.",
    },
    {
      slug: "tree-rings-history",
      left: "OAK TREE",
      right: "DIARY",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "ANNUAL RINGS",
      sampleGeniusWhy: "Every drought, fire, and wet spring is logged inside the trunk.",
    },
    {
      slug: "garlic-vampire-date",
      left: "GARLIC BREAD",
      right: "FIRST DATE",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "MUTUAL PACT",
      sampleGeniusWhy: "Either both people eat it or nobody survives the conversation.",
    },
    {
      slug: "umbrella-forecast",
      left: "UMBRELLA",
      right: "INSURANCE",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "CARRYING PREVENTS RAIN",
      sampleGeniusWhy: "Bring it and skies stay clear; leave it home and it pours.",
    },
  ],

  // DAY SET 12
  [
    {
      slug: "bluetooth-telepathy",
      left: "BLUETOOTH",
      right: "VIKING KING",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "HARALD'S RUNE",
      sampleGeniusWhy: "Named after King Harald Bluetooth, whose runes form the logo.",
    },
    {
      slug: "theme-song-pavlov",
      left: "THEME SONG",
      right: "PAVLOV'S DOG",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "INSTANT CONDITIONING",
      sampleGeniusWhy: "Three intro notes trigger nostalgia before the title card appears.",
    },
    {
      slug: "diamond-pencil",
      left: "DIAMOND",
      right: "PENCIL",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "CARBON ALLOTROPES",
      sampleGeniusWhy: "Identical carbon atoms rearranged into priceless gem or graphite.",
    },
    {
      slug: "ketchup-physics",
      left: "KETCHUP",
      right: "EARTHQUAKE",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "SHEAR THINNING",
      sampleGeniusWhy: "Nothing moves until sudden force unleashes everything at once.",
    },
    {
      slug: "shopping-cart-wheel",
      left: "SHOPPING CART",
      right: "REBELLION",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "ROGUE WHEEL",
      sampleGeniusWhy: "Three wheels obey physics while the fourth charts its own destiny.",
    },
  ],

  // DAY SET 13
  [
    {
      slug: "browser-tabs-brain",
      left: "BROWSER TABS",
      right: "HOARDING",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "FAVICON ONLY",
      sampleGeniusWhy: "Seventy-four open pages shrunk down to unreadable microscopic icons.",
    },
    {
      slug: "sequel-lightning",
      left: "MOVIE SEQUEL",
      right: "LIGHTNING",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "RARELY STRIKES TWICE",
      sampleGeniusWhy: "Bigger budget rarely recaptures the original's accidental magic.",
    },
    {
      slug: "lighthouse-pulsar",
      left: "LIGHTHOUSE",
      right: "NEUTRON STAR",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "ROTATING BEAM",
      sampleGeniusWhy: "Spinning cosmic beacons sweeping regular flashes across the dark.",
    },
    {
      slug: "taco-engineering",
      left: "HARD TACO",
      right: "EARTHQUAKE FAULT",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "FIRST-BITE FRACTURE",
      sampleGeniusWhy: "One structural crunch splits the entire hull down the spine.",
    },
    {
      slug: "autocorrect-sabotage",
      left: "AUTOCORRECT",
      right: "DUCK",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "POLITE CENSORSHIP",
      sampleGeniusWhy: "Turning every heated text into waterfowl against your will.",
    },
  ],

  // DAY SET 14
  [
    {
      slug: "loading-bar-philosophy",
      left: "LOADING BAR",
      right: "PATIENCE",
      category: "tech",
      difficulty: 1,
      sampleGeniusAnswer: "99% ETERNITY",
      sampleGeniusWhy: "The final one percent always lasts longer than the first ninety-nine.",
    },
    {
      slug: "cliffhanger-oxygen",
      left: "CLIFFHANGER",
      right: "GRAVITY",
      category: "pop",
      difficulty: 2,
      sampleGeniusAnswer: "SUSPENDED FALL",
      sampleGeniusWhy: "Freezing the story right before impact so you must tune back in.",
    },
    {
      slug: "aurora-solar-wind",
      left: "NORTHERN LIGHTS",
      right: "NEON SIGN",
      category: "science",
      difficulty: 3,
      sampleGeniusAnswer: "EXCITED GASES",
      sampleGeniusWhy: "Charged particles energizing atmospheric gases into vivid glow.",
    },
    {
      slug: "tea-bag-patience",
      left: "TEA BAG",
      right: "PLOT TWIST",
      category: "food",
      difficulty: 4,
      sampleGeniusAnswer: "NEEDS STEEPING",
      sampleGeniusWhy: "Rushing it leaves you with weak flavor and no payoff.",
    },
    {
      slug: "mattress-tag-outlaw",
      left: "MATTRESS TAG",
      right: "OUTLAW",
      category: "chaos",
      difficulty: 5,
      sampleGeniusAnswer: "PENALTY OF LAW",
      sampleGeniusWhy: "Threatening federal prosecution over a paper label consumers can rip.",
    },
  ],
];

// Epoch day for readable Daily numbering (e.g. DAILY #19, #20, ...)
const LAUNCH_EPOCH_DAY = Math.floor(Date.UTC(2026, 11, 1) / 86_400_000);

export function getUtcDayNumber(dayOffset = 0, now = new Date()): number {
  const utcDay = Math.floor(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) /
      86_400_000
  );
  return utcDay + dayOffset;
}

export function getDailyPuzzleNumber(dayOffset = 0, now = new Date()): number {
  const utcDay = getUtcDayNumber(dayOffset, now);
  return Math.max(1, utcDay - LAUNCH_EPOCH_DAY + 1);
}

export function getDailyDateLabel(dayOffset = 0, now = new Date()): string {
  const utcDay = getUtcDayNumber(dayOffset, now);
  return new Date(utcDay * 86_400_000).toISOString().slice(0, 10);
}

export function getDailySetForDay(dayOffset = 0, now = new Date()): BridgePair[] {
  const utcDay = getUtcDayNumber(dayOffset, now);
  const setIndex =
    ((utcDay % DAILY_SETS.length) + DAILY_SETS.length) % DAILY_SETS.length;
  const dateSeed = getDailyDateLabel(dayOffset, now);
  const rawSet = DAILY_SETS[setIndex] ?? DAILY_SETS[0];

  // Runtime safety filter ensuring reserved home hero pairs never leak into daily sets
  const safeSet = rawSet.filter((p) => !RESERVED_HOME_PAIR_IDS.has(p.slug as never));

  return safeSet.map((p, idx) => ({
    id: `daily-${dateSeed}-${idx + 1}-${p.slug}`,
    left: p.left,
    right: p.right,
    packId: "daily",
    category: p.category,
    difficulty: p.difficulty,
    sampleGeniusAnswer: p.sampleGeniusAnswer,
    sampleGeniusWhy: p.sampleGeniusWhy,
  }));
}
