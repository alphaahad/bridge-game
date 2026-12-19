import type { ThemeCategoryId } from "@/lib/themes";
import type { BridgePair } from "@/data/pairs";

export type ConceptCategory =
  | "tech"
  | "pop"
  | "science"
  | "food"
  | "places"
  | "chaos";

export interface ConceptEntry {
  word: string;
  category: ConceptCategory;
}

/**
 * 504 curated, culturally recognizable concepts across 6 categories
 * (84 per category = 126,756 unique pair combinations).
 */
export const CONCEPT_BANK: Record<ConceptCategory, string[]> = {
  tech: [
    "NVIDIA", "SLACK", "CAPTCHA", "BITCOIN", "COOKIES", "CLOUD",
    "PROMPT INJECTION", "LINKEDIN", "IPHONE", "BLUETOOTH", "WIFI", "ALGORITHM",
    "DARK MODE", "QR CODE", "AIRDROP", "ZOOM FATIGUE", "GIT MERGE", "FIREWALL",
    "DEEPFAKE", "DRONE", "TESLA", "SPACEX", "STARLINK", "CRYPTO WALLET",
    "NFT", "API KEY", "SERVER FARM", "SILICON VALLEY", "PITCH DECK", "SEED ROUND",
    "CRYPTO BRO", "SMARTWATCH", "VR HEADSET", "ROBOT VACUUM", "AUTOCORRECT", "SPAM FOLDER",
    "INCOGNITO TAB", "PAYWALL", "TWO-FACTOR", "PASSWORD123", "BLUE SCREEN", "ETHERNET",
    "USB-C", "FIBER OPTIC", "QUANTUM BIT", "NEURAL NET", "CHATBOT", "OPEN SOURCE",
    "BUG BOUNTY", "ZERO DAY", "PHISHING", "RANSOMWARE", "VPN", "DATA BROKER",
    "GPS", "GOOGLE MAPS", "UBER SURGE", "DOORDASH", "SUBSTACK", "DISCORD",
    "REDDIT MOD", "WIKIPEDIA", "WAYBACK MACHINE", "YOUTUBE ADS", "SPOTIFY WRAPPED", "KINDLE",
    "AIRPODS", "MECH KEYBOARD", "STANDING DESK", "DUAL MONITOR", "TOUCHSCREEN", "BATTERY 1%",
    "AIRPLANE MODE", "LOW POWER", "SCREENSHOT", "VOICE NOTE", "READ RECEIPT", "TYPING DOTS",
    "GHOSTING", "DOOMSCROLL", "MEME COIN", "HACKATHON", "FOUNDER MODE", "UNICORN",
  ],
  pop: [
    "TAYLOR SWIFT", "BARBIE", "OPPENHEIMER", "NETFLIX", "CROCS", "RICKROLL",
    "MONA LISA", "TINDER", "STAR WARS", "BATMAN", "HARRY POTTER", "POKEMON",
    "MARIO KART", "MINECRAFT", "FORTNITE", "GTA VI", "THE SIMPSONS", "SPONGEBOB",
    "SHREK", "GODZILLA", "JURASSIC PARK", "THE MATRIX", "INCEPTION", "TITANIC",
    "OSCAR SLAP", "MET GALA", "COACHELLA", "SUPER BOWL", "EUROVISION", "K-POP",
    "ANIME", "STUDIO GHIBLI", "MARVEL", "DISNEY ADULT", "PIXAR", "LEGO",
    "HOT WHEELS", "UNO REVERSE", "MONOPOLY", "CHESS", "SCRABBLE", "WORDLE",
    "CROSSWORD", "TAROT CARDS", "ASTROLOGY", "TRUE CRIME", "PODCAST BRO", "REALITY TV",
    "BACHELOR ROSE", "KARDASHIANS", "BEYONCE", "DRAKE", "ELVIS", "THE BEATLES",
    "VINYL RECORD", "CASSETTE TAPE", "BLOCKBUSTER", "MTV CRIBS", "PAPARAZZI", "RED CARPET",
    "PLOT TWIST", "CLIFFHANGER", "POST-CREDITS", "SPOILER ALERT", "FAN FICTION", "COSPLAY",
    "EASTER EGG", "SPEEDRUN", "BOSS FIGHT", "CHEAT CODE", "NPC", "MAIN CHARACTER",
    "VILLAIN ARC", "ROM-COM", "HORROR ATTIC", "LAUGH TRACK", "STAND-UP", "MAGICIAN",
    "CLOWN", "CIRCUS", "KARAOKE", "ESCAPE ROOM", "LASER TAG", "ARCADE TOKEN",
  ],
  science: [
    "NASA", "GRAVITY", "ROSETTA STONE", "NAPOLEON", "CLEOPATRA", "MARS",
    "RUST", "DINOSAUR", "BLACK HOLE", "BIG BANG", "QUANTUM LEAP", "RELATIVITY",
    "EVOLUTION", "DNA", "MITOCHONDRIA", "PHOTOSYNTHESIS", "OXYGEN", "CARBON",
    "GOLD", "DIAMOND", "MERCURY", "URANIUM", "POTASSIUM", "MAGNET",
    "LIGHTNING", "ECLIPSE", "COMET", "ASTEROID", "MOON LANDING", "VOYAGER",
    "HUBBLE", "MILKY WAY", "DARK MATTER", "TIME TRAVEL", "WORMHOLE", "ENTROPY",
    "THERMODYNAMICS", "FRICTION", "PENDULUM", "COMPASS", "TELESCOPE", "MICROSCOPE",
    "VACCINE", "PENICILLIN", "X-RAY", "DOPAMINE", "ADRENALINE", "REM SLEEP",
    "DEJA VU", "PLACEBO", "ICE AGE", "VOLCANO", "TSUNAMI", "EARTHQUAKE",
    "TECTONIC PLATE", "FOSSIL", "PYRAMIDS", "COLOSSEUM", "TROJAN HORSE", "POMPEII",
    "ATLANTIS", "VIKINGS", "SAMURAI", "SPARTANS", "SILK ROAD", "PRINTING PRESS",
    "RENAISSANCE", "GUILLOTINE", "GOLD RUSH", "STEAM ENGINE", "MORSE CODE", "COLD WAR",
    "BERLIN WALL", "SPACE RACE", "CHERNOBYL", "MAGELLAN", "DARWIN", "EINSTEIN",
    "NIKOLA TESLA", "MARIE CURIE", "GALILEO", "ARCHIMEDES", "PLATO", "SUNDIAL",
  ],
  food: [
    "BANANA", "ESPRESSO", "FRIDGE", "APPLE", "AVOCADO TOAST", "SOURDOUGH",
    "PIZZA", "SUSHI", "RAMEN", "TACOS", "CROISSANT", "DONUT",
    "BAGEL", "MATCHA", "BOBA TEA", "ENERGY DRINK", "SPARKLING WATER", "COLD BREW",
    "OAT MILK", "HOT SAUCE", "SRIRACHA", "GARLIC BREAD", "CHEESE PULL", "SHREDDED CHEESE",
    "PEANUT BUTTER", "NUTELLA", "MAPLE SYRUP", "HONEY", "POPCORN", "NACHOS",
    "FRENCH FRIES", "KETCHUP", "PICKLES", "OLIVE OIL", "TRUFFLE", "CAVIAR",
    "OYSTER", "LOBSTER", "BACON", "PANCAKES", "WAFFLES", "ICE CREAM",
    "GELATO", "TIRAMISU", "DARK CHOCOLATE", "GUMMY BEARS", "FORTUNE COOKIE", "INSTANT NOODLES",
    "AIR FRYER", "MICROWAVE", "TOASTER", "BLENDER", "CAST IRON", "TUPPERWARE",
    "SPONGE", "DISHWASHER", "LAUNDRY BASKET", "MISSING SOCK", "ALARM CLOCK", "SNOOZE BUTTON",
    "TOOTHBRUSH", "SHOWER THOUGHT", "HOT SHOWER", "COLD PLUNGE", "UMBRELLA", "SUNGLASSES",
    "BACKPACK", "SUITCASE", "PASSPORT", "BOARDING PASS", "MIDDLE SEAT", "JET LAG",
    "GROCERY CART", "SELF CHECKOUT", "COUPON", "TIP SCREEN", "COSTCO HOTDOG", "VENDING MACHINE",
    "DRIVE-THRU", "HAPPY HOUR", "BRUNCH", "BUFFET", "LEFTOVERS", "MIDNIGHT SNACK",
  ],
  places: [
    "IKEA", "LABYRINTH", "WALL STREET", "GAS STATION", "DENTIST", "DMV",
    "AIRPORT TSA", "DUTY FREE", "HOTEL LOBBY", "ELEVATOR", "ESCALATOR", "SUBWAY",
    "ROUNDABOUT", "TRAFFIC JAM", "TOLL BOOTH", "PARKING GARAGE", "CAR WASH", "LAUNDROMAT",
    "BARBERSHOP", "GYM LOCKER", "SAUNA", "INFINITY POOL", "WATER PARK", "ROLLER COASTER",
    "CASINO", "LAS VEGAS", "TIMES SQUARE", "CENTRAL PARK", "EIFFEL TOWER", "THE LOUVRE",
    "VENICE", "TOKYO", "BROADWAY", "HOLLYWOOD", "ANTARCTICA", "SAHARA DESERT",
    "AMAZON JUNGLE", "MOUNT EVEREST", "MARIANA TRENCH", "BERMUDA TRIANGLE", "AREA 51", "WHITE HOUSE",
    "PENTAGON", "COURTROOM", "LIBRARY", "MUSEUM", "PLANETARIUM", "AQUARIUM",
    "ZOO", "BOTANICAL GARDEN", "GREENHOUSE", "FARMERS MARKET", "FLEA MARKET", "THRIFT STORE",
    "PAWN SHOP", "HARDWARE STORE", "PHARMACY", "WAITING ROOM", "EMERGENCY ROOM", "UNIVERSITY",
    "DORM ROOM", "CAFETERIA", "CUBICLE", "CONFERENCE ROOM", "WATER COOLER", "ROOFTOP BAR",
    "SPEAKEASY", "DINER BOOTH", "BOWLING ALLEY", "MINI GOLF", "SKI LIFT", "CAMPFIRE",
    "TREEHOUSE", "LIGHTHOUSE", "SUBMARINE", "CRUISE SHIP", "SPACE STATION", "BUNKER",
    "HAUNTED HOUSE", "BASEMENT", "GARAGE SALE", "TOWER BRIDGE", "DRIVE-IN", "BOOKSTORE",
  ],
  chaos: [
    "PIGEON", "GOVERNMENT", "2 AM", "RECEIPT", "SCARF", "SHARK",
    "PANIC ATTACK", "SMALL TALK", "TRUST ISSUES", "SLEEP DEPRIVATION", "SPORT MODE", "TAXES",
    "RENT DUE", "INFLATION", "JURY DUTY", "HOA", "PARKING TICKET", "JUNK DRAWER",
    "CABLE TANGLE", "STUBBED TOE", "BRAIN FREEZE", "HICCUPS", "SNEEZE", "YAWN",
    "CRINGE MEMORY", "IMPOSTER SYNDROME", "BURNOUT", "PROCRASTINATION", "SUNDAY SCARIES", "MONDAY MORNING",
    "REPLY ALL", "WRONG CHAT", "ACCIDENTAL LIKE", "SCREEN SHARE", "MUTED MIC", "BAD HAIRCUT",
    "3 AM CAT", "RACCOON", "SEAGULL", "GOOSE", "FLORIDA MAN", "BIGFOOT",
    "ALIEN ABDUCTION", "FLAT EARTH", "SIMULATION", "GLITCH", "MANDELA EFFECT", "CONSPIRACY",
    "TIN FOIL HAT", "PYRAMID SCHEME", "MLM", "SCAM CALL", "EXTENDED WARRANTY", "TERMS OF SERVICE",
    "FINE PRINT", "HOLD MUSIC", "CUSTOMER SUPPORT", "GROUP PROJECT", "ICEBREAKER", "TEAM BUILDING",
    "OFFICE BIRTHDAY", "SECRET SANTA", "REGIFTING", "WHITE ELEPHANT", "WEDDING SPEECH", "FAMILY DINNER",
    "AWKWARD WAVE", "FAKE LAUGH", "EYE CONTACT", "POCKET DIAL", "DEAD BATTERY", "SLOW WALKER",
    "LOUD CHEWER", "RECLINED SEAT", "OVERHEAD BIN", "LOST LUGGAGE", "WET SOCKS", "PAPER CUT",
    "STATIC SHOCK", "MOSQUITO", "WASPS", "GLITTER", "CVS RECEIPT", "TAX AUDIT",
  ],
};

export const ALL_CONCEPTS: ConceptEntry[] = (
  Object.keys(CONCEPT_BANK) as ConceptCategory[]
).flatMap((category) =>
  CONCEPT_BANK[category].map((word) => ({ word, category }))
);

export const TOTAL_CONCEPT_COUNT = ALL_CONCEPTS.length;
export const TOTAL_POSSIBLE_PAIRS = Math.floor(
  (TOTAL_CONCEPT_COUNT * (TOTAL_CONCEPT_COUNT - 1)) / 2
);

export function pairHash(left: string, right: string): string {
  const [a, b] = [left.trim().toUpperCase(), right.trim().toUpperCase()].sort();
  return `${a}|${b}`;
}

export function conceptCategoryToTheme(cat: ConceptCategory): ThemeCategoryId {
  switch (cat) {
    case "tech":
      return "tech";
    case "pop":
      return "pop";
    case "science":
      return "science";
    case "food":
      return "food";
    case "places":
      return "daily";
    case "chaos":
      return "chaos";
  }
}

export function themeToConceptCategories(
  theme: ThemeCategoryId | "mix"
): ConceptCategory[] {
  switch (theme) {
    case "tech":
      return ["tech"];
    case "pop":
      return ["pop"];
    case "science":
      return ["science"];
    case "food":
      return ["food", "places"];
    case "chaos":
      return ["chaos"];
    case "daily":
    case "mix":
    default:
      return ["tech", "pop", "science", "food", "places", "chaos"];
  }
}

/**
 * Procedural Pair Generator for Endless Rush & 6 Category Cartridges.
 * - Favors cross-category collisions in "mix" / "daily" mode for maximum lateral comedy.
 * - Tracks seen pair hashes via excludeHashes so players never see repeats.
 * - Optionally deduplicates individual concept strings via excludeWords so no word
 *   ever appears twice in the same 5-span run.
 */
export function drawRandomPair(
  category: ThemeCategoryId | "mix" = "mix",
  excludeHashes: Set<string> = new Set(),
  excludeWords: Set<string> = new Set()
): BridgePair {
  const allowedCats = themeToConceptCategories(category);
  const basePool =
    category === "mix" || category === "daily"
      ? ALL_CONCEPTS
      : ALL_CONCEPTS.filter((c) => allowedCats.includes(c.category));

  const freshPool = basePool.filter((c) => !excludeWords.has(c.word));
  const pool = freshPool.length >= 2 ? freshPool : basePool;

  let leftEntry = pool[Math.floor(Math.random() * pool.length)];
  let rightEntry = pool[Math.floor(Math.random() * pool.length)];

  for (let attempt = 0; attempt < 80; attempt++) {
    leftEntry = pool[Math.floor(Math.random() * pool.length)];
    if (excludeWords.has(leftEntry.word) && freshPool.length >= 2) continue;

    // In mix/daily mode, favor cross-category pairings 85% of the time for comedy
    const wantCrossCategory =
      (category === "mix" || category === "daily") && Math.random() < 0.85;
    const candidatePool = wantCrossCategory
      ? pool.filter(
          (c) => c.category !== leftEntry.category && c.word !== leftEntry.word
        )
      : pool.filter((c) => c.word !== leftEntry.word);

    if (candidatePool.length === 0) continue;
    rightEntry =
      candidatePool[Math.floor(Math.random() * candidatePool.length)];

    if (leftEntry.word === rightEntry.word) continue;
    if (excludeWords.has(rightEntry.word) && freshPool.length >= 2) continue;

    const hash = pairHash(leftEntry.word, rightEntry.word);
    if (!excludeHashes.has(hash)) {
      excludeHashes.add(hash);
      break;
    }
  }

  excludeWords.add(leftEntry.word);
  excludeWords.add(rightEntry.word);

  const themeCategory: ThemeCategoryId =
    category === "mix"
      ? conceptCategoryToTheme(leftEntry.category)
      : category;

  return {
    id: `proc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    left: leftEntry.word,
    right: rightEntry.word,
    packId: category === "mix" ? "daily" : category,
    category: themeCategory,
    difficulty: (Math.floor(Math.random() * 5) + 1) as 1 | 2 | 3 | 4 | 5,
    sampleGeniusAnswer: "",
    sampleGeniusWhy: "",
  };
}

/**
 * Generates a fresh 5-span procedural cartridge run for any of the 6 category themes,
 * guaranteeing 10 distinct concepts (zero duplicate words within the same 5-span session).
 */
export function drawCartridgeRun(
  category: ThemeCategoryId,
  count = 5,
  excludeHashes: Set<string> = new Set()
): BridgePair[] {
  const pairs: BridgePair[] = [];
  const usedWords = new Set<string>();
  for (let i = 0; i < count; i++) {
    const p = drawRandomPair(category, excludeHashes, usedWords);
    pairs.push({
      ...p,
      difficulty: Math.min(5, i + 1) as 1 | 2 | 3 | 4 | 5,
    });
  }
  return pairs;
}
