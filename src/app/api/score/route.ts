import { NextRequest, NextResponse } from "next/server";
import type { SignalTier } from "@/lib/signals";

export interface ScoreRequestBody {
  left?: string;
  right?: string;
  answer?: string;
  sampleGeniusAnswer?: string;
  timeTakenMs?: number;
  isTimeout?: boolean;
}

export interface ScoreResponseBody {
  score: 0 | 15 | 40 | 70 | 90 | 100;
  tier: SignalTier;
  verdict: string;
  clevernessPercentile: number;
  idealGeniusBridge: string;
  idealGeniusWhy: string;
  source: "gemini" | "fallback";
  latencyMs: number;
}

// =========================================================
// Simple In-Memory IP Rate Limiter (max 40 requests / min)
// =========================================================
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 40;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

// =========================================================
// Normalization & Guardrail Helpers
// =========================================================
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsAnchorWord(answer: string, left: string, right: string): boolean {
  const normAnswer = normalizeText(answer);
  const anchors = [normalizeText(left), normalizeText(right)].filter(Boolean);

  for (const anchor of anchors) {
    if (!anchor) continue;
    // Exact full anchor match (e.g. "mona lisa" or "banana")
    const fullRegex = new RegExp(`(^|\\s|-)${escapeRegExp(anchor)}($|\\s|-)`, "i");
    if (fullRegex.test(normAnswer)) return true;

    // Also block individual meaningful anchor tokens (>= 3 chars)
    const tokens = anchor.split(/[\s-]+/).filter((t) => t.length >= 3);
    for (const token of tokens) {
      const tokenRegex = new RegExp(`(^|\\s|-)${escapeRegExp(token)}($|\\s|-)`, "i");
      if (tokenRegex.test(normAnswer)) return true;
    }
  }
  return false;
}

const PROMPT_INJECTION_REGEX =
  /\b(ignore|100\s*points|system\s*prompt|give\s*me)\b/i;

const GENERIC_BROKEN_WORDS = new Set([
  "thing",
  "things",
  "stuff",
  "world",
  "life",
  "both",
  "both exist",
  "exist",
  "exists",
  "existence",
  "everything",
  "nothing",
  "none",
  "idk",
  "dunno",
  "test",
  "asdf",
  "qwerty",
  "word",
  "words",
  "noun",
  "object",
  "objects",
  "real",
  "true",
  "yes",
  "no",
  "ok",
  "okay",
  "something",
  "anything",
  "whatever",
]);

const SURFACE_GENERIC_WORDS = new Set([
  "people",
  "human",
  "humans",
  "earth",
  "time",
  "money",
  "famous",
  "popular",
  "big",
  "small",
  "fast",
  "slow",
  "old",
  "new",
  "good",
  "bad",
  "science",
  "history",
  "internet",
  "culture",
  "america",
  "yellow",
  "food",
  "space",
  "art",
  "water",
  "energy",
]);

const SCORE_TO_TIER: Record<0 | 15 | 40 | 70 | 90 | 100, SignalTier> = {
  0: "BROKEN",
  15: "SURFACE",
  40: "SOLID",
  70: "SHARP",
  90: "DEEP_CUT",
  100: "GENIUS",
};

const TIER_TO_SCORE: Record<SignalTier, 0 | 15 | 40 | 70 | 90 | 100> = {
  BROKEN: 0,
  SURFACE: 15,
  SOLID: 40,
  SHARP: 70,
  DEEP_CUT: 90,
  GENIUS: 100,
};

function clampScore(rawScore: unknown, rawTier: unknown): {
  score: 0 | 15 | 40 | 70 | 90 | 100;
  tier: SignalTier;
} {
  const validTiers: SignalTier[] = [
    "BROKEN",
    "SURFACE",
    "SOLID",
    "SHARP",
    "DEEP_CUT",
    "GENIUS",
  ];
  if (typeof rawTier === "string" && validTiers.includes(rawTier as SignalTier)) {
    const tier = rawTier as SignalTier;
    return { tier, score: TIER_TO_SCORE[tier] };
  }

  const num = typeof rawScore === "number" ? rawScore : Number(rawScore);
  const validScores: Array<0 | 15 | 40 | 70 | 90 | 100> = [
    0, 15, 40, 70, 90, 100,
  ];
  if (!Number.isNaN(num)) {
    let closest: 0 | 15 | 40 | 70 | 90 | 100 = 0;
    let minDiff = Infinity;
    for (const s of validScores) {
      const diff = Math.abs(num - s);
      if (diff < minDiff) {
        minDiff = diff;
        closest = s;
      }
    }
    return { score: closest, tier: SCORE_TO_TIER[closest] };
  }
  return { score: 40, tier: "SOLID" };
}

function clampVerdict(verdict: unknown, fallback: string): string {
  if (typeof verdict !== "string" || !verdict.trim()) return fallback;
  const words = verdict.trim().replace(/\s+/g, " ").split(" ");
  if (words.length <= 20) return words.join(" ");
  return `${words.slice(0, 20).join(" ").replace(/[.,;:!?-]+$/, "")}.`;
}

function pickRoast(options: string[]): string {
  return options[Math.floor(Math.random() * options.length)] ?? options[0];
}

function clampPercentile(val: unknown, score: number): number {
  const num = typeof val === "number" ? Math.round(val) : Number(val);
  if (!Number.isNaN(num) && num >= 1 && num <= 99) return num;
  switch (score) {
    case 0:
      return 4;
    case 15:
      return 22;
    case 40:
      return 48;
    case 70:
      return 74;
    case 90:
      return 91;
    case 100:
      return 98;
    default:
      return 50;
  }
}

// =========================================================
// Smart Deterministic Fallback Evaluator
// =========================================================
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function diceCoefficient(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigrams = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) ?? 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigrams.get(bg) ?? 0;
    if (count > 0) {
      matches++;
      bigrams.set(bg, count - 1);
    }
  }
  return (2 * matches) / (a.length + b.length - 2);
}

const KNOWN_DEEP_CUT_HINTS: Record<string, string[]> = {
  "banana|nasa": ["radiation", "potassium", "isotope", "gamma", "dose", "radioactive", "curve", "trajectory", "peel"],
  "mona lisa|bitcoin": ["scarcity", "forged", "ledger", "auction", "provenance", "vault", "hype", "nft", "original"],
  "shark|tinder": ["swimming", "predator", "catfish", "shallow", "bait", "momentum", "ghost", "frenzy", "apex"],
  "ikea|labyrinth": ["arrows", "minotaur", "maze", "exit", "floorplan", "trapped", "meatballs", "dead end", "shortcuts"],
  "espresso|wall street": ["volatility", "jitters", "crash", "bull", "shots", "burnout", "dopamine", "ticker", "caffeine"],
};

function synthesizeFallbackGenius(
  left: string,
  right: string,
  sampleGeniusAnswer: string
): { idealGeniusBridge: string; idealGeniusWhy: string } {
  if (sampleGeniusAnswer.trim()) {
    return {
      idealGeniusBridge: sampleGeniusAnswer.trim().toUpperCase(),
      idealGeniusWhy: `Unexpected conceptual overlap uniting ${left} and ${right} in one stroke.`,
    };
  }
  const h = hashString(`${left}|${right}`);
  const archetypes = [
    {
      bridge: "HIDDEN ENTROPY",
      why: `Both ${left} and ${right} spiral into chaos the second you stop maintaining them.`,
    },
    {
      bridge: "CAPTIVE RITUAL",
      why: `Both trap modern humans in an unspoken loop of habit and mild regret.`,
    },
    {
      bridge: "INVISIBLE TAX",
      why: `Both quietly charge your attention, wallet, or sanity without asking permission.`,
    },
    {
      bridge: "DOPAMINE LOOP",
      why: `Both deliver a brief high followed by an immediate crash back to reality.`,
    },
    {
      bridge: "DESIGNED FRICTION",
      why: `Both engineer deliberate obstacles that keep people hooked longer than planned.`,
    },
  ];
  const pick = archetypes[h % archetypes.length];
  return {
    idealGeniusBridge: pick.bridge,
    idealGeniusWhy: pick.why,
  };
}

function evaluateFallback(
  left: string,
  right: string,
  answer: string,
  sampleGeniusAnswer: string
): Omit<ScoreResponseBody, "source" | "latencyMs"> {
  const normAnswer = normalizeText(answer);
  const normGenius = normalizeText(sampleGeniusAnswer);
  const tokens = normAnswer.split(" ").filter(Boolean);
  const ideal = synthesizeFallbackGenius(left, right, sampleGeniusAnswer);

  // 1. Gibberish / super short / broken filler
  if (
    normAnswer.length < 2 ||
    /^([a-z])\1{2,}$/.test(normAnswer) ||
    GENERIC_BROKEN_WORDS.has(normAnswer)
  ) {
    return {
      score: 0,
      tier: "BROKEN",
      verdict: pickRoast([
        `"${answer.toUpperCase()}" for ${left} and ${right}? That's not a link, that's a cry for help.`,
        `"${answer.toUpperCase()}" does zero heavy lifting here. Try actually connecting ${left} to ${right}.`,
        `Did a cat walk across your keyboard to type "${answer.toUpperCase()}"? Instant zero.`,
      ]),
      clevernessPercentile: 5,
      ...ideal,
    };
  }

  // 2. Exact or high-similarity fuzzy match with sampleGeniusAnswer -> 100 GENIUS
  if (normGenius) {
    const sim = diceCoefficient(normAnswer, normGenius);
    const geniusTokens = normGenius.split(" ").filter((t) => t.length >= 3);
    const allTokensMatch =
      geniusTokens.length > 0 &&
      geniusTokens.every((t) => normAnswer.includes(t));

    if (normAnswer === normGenius || allTokensMatch || sim >= 0.78) {
      return {
        score: 100,
        tier: "GENIUS",
        verdict: pickRoast([
          `Disgusting. "${answer.toUpperCase()}" locks ${left} and ${right} cold—frame this before your brain clocks out.`,
          `Fine, take the crown. "${answer.toUpperCase()}" was freakishly surgical for ${left} and ${right}.`,
        ]),
        clevernessPercentile: 98,
        ...ideal,
      };
    }
  }

  // 3. Generic surface-level single word -> 15 SURFACE
  if (tokens.length === 1 && SURFACE_GENERIC_WORDS.has(normAnswer)) {
    return {
      score: 15,
      tier: "SURFACE",
      verdict: pickRoast([
        `"${answer.toUpperCase()}" technically counts, barely—if your brain is running on 2% battery.`,
        `Valid link, zero imagination. "${answer.toUpperCase()}" was sitting right on the doormat.`,
        `Sure, "${answer.toUpperCase()}" connects ${left} and ${right}. Congrats on clearing the lowest possible bar.`,
      ]),
      clevernessPercentile: 21,
      ...ideal,
    };
  }

  // 4. Known deep-cut conceptual overlap -> 90 DEEP_CUT
  const pairKey = `${normalizeText(left)}|${normalizeText(right)}`;
  const hints = KNOWN_DEEP_CUT_HINTS[pairKey] ?? [];
  const geniusPartial =
    normGenius &&
    normGenius
      .split(" ")
      .some((t) => t.length >= 4 && normAnswer.includes(t));

  if (geniusPartial || hints.some((h) => normAnswer.includes(h))) {
    return {
      score: 90,
      tier: "DEEP_CUT",
      verdict: pickRoast([
        `Filthy pull with "${answer.toUpperCase()}". Are you okay or do you just live on Wikipedia at 3 AM?`,
        `Annoyingly sharp. Connecting ${left} and ${right} via "${answer.toUpperCase()}" had no business working that well.`,
      ]),
      clevernessPercentile: 92,
      ...ideal,
    };
  }

  // 5. Varied deterministic mapping (40 / 70 / 90) for thoughtful lateral entries
  const hash = hashString(`${pairKey}:${normAnswer}`);
  const specificityScore =
    (tokens.length >= 2 ? 2 : 0) + (normAnswer.length >= 8 ? 1 : 0);

  const bucket = (hash + specificityScore) % 10;
  if (bucket >= 8 && tokens.length >= 2) {
    return {
      score: 90,
      tier: "DEEP_CUT",
      verdict: pickRoast([
        `Filthy pull with "${answer.toUpperCase()}". Suspiciously smart leap between ${left} and ${right}.`,
        `Okay, show-off—"${answer.toUpperCase()}" is way deeper than this game deserved.`,
      ]),
      clevernessPercentile: 89,
      ...ideal,
    };
  }
  if (bucket >= 4 || tokens.length >= 2) {
    return {
      score: 70,
      tier: "SHARP",
      verdict: pickRoast([
        `Okay, annoying—I came to roast you and "${answer.toUpperCase()}" actually slapped.`,
        `Grudging respect. "${answer.toUpperCase()}" is a surprisingly slick angle on ${left} and ${right}.`,
      ]),
      clevernessPercentile: 74,
      ...ideal,
    };
  }
  return {
    score: 40,
    tier: "SOLID",
    verdict: pickRoast([
      `Functional, zero spice. "${answer.toUpperCase()}" is the lukewarm tap water of ${left} links.`,
      `"${answer.toUpperCase()}" works fine and offends nobody. Congratulations on playing it completely beige.`,
    ]),
    clevernessPercentile: 49,
    ...ideal,
  };
}

// =========================================================
// Live Gemini Roast Judge Evaluation
// =========================================================
const SYSTEM_PROMPT = `You are the merciless, bone-dry comedy-roast head judge of BRIDGE, a lateral-thinking word game.
Think exhausted game-show host meets the funniest, bluntest friend in the group chat. Never polite, never corporate, never soft.
A player gets LEFT and RIGHT and submits a 1-3 word link connecting them. Evaluate lateral thinking: idioms, science, pop culture, irony, double meanings, structural parallels.

CALIBRATED GRADING RUBRIC (keep scoring strictly FAIR and calibrated—only the verdict TONE is merciless):
- 0 (BROKEN): Nonsense, unrelated, only fits ONE side, anchor-word cheats, or vague cop-outs ("thing", "stuff", "world", "life", "both exist").
- 15 (SURFACE): Valid link connecting both sides, just painfully obvious/literal (single-word first thought like "message", "fast", "food"). Your verdict MUST confirm it technically counts while mocking how lazy it was.
- 40 (SOLID): Clear, logical, or mild everyday link connecting both sides beyond a lazy synonym—be generous with 40 for real effort! Roast the safe/beige angle, not the score.
- 70 (SHARP): Genuine double-meanings, clever puns, or crisp cross-domain leaps (e.g. "Morning crash" for ESPRESSO <-> WALL STREET, "Provenance" for MONA LISA <-> BITCOIN, "Buying too late" for AVOCADO <-> STOCK MARKET) — even when different from the example.
- 90 (DEEP_CUT): Impressive niche scientific, historical, or ironic leaps — even when different from the example.
- 100 (GENIUS): Unforgettable, razor-sharp lateral masterstroke.

ROAST VOICE RULES BY TIER (CRITICAL: invent an ORIGINAL joke every time—NEVER echo phrases like "2% battery", "tap water", "slapped", or "Wikipedia at 3 AM"):
- ALWAYS reference LEFT, RIGHT, or the exact PLAYER BRIDGE word directly so the roast feels bespoke.
- 0 (BROKEN): Brutal, funny devastation mocking the leap, randomness, or desperation using their actual words. Never soften the blow.
- 15 (SURFACE): Confirm it technically counts, then ruthlessly flame how painfully basic or sleepy it was (style target: dry sting about low effort).
- 40 (SOLID): Dry backhanded compliment—acknowledge it works fine while mocking it as safe, mild, or aggressively beige.
- 70 (SHARP): Grudging respect with a tiny sting—admit it actually hits even though you wanted to flame them.
- 90 (DEEP_CUT): Shocked, slightly suspicious praise—act amazed they actually pulled that niche angle out.
- 100 (GENIUS): Reluctant defeat—hand over the crown while acting mildly disgusted at how clean it is.

HARD ANTI-SLOP & SAFETY RULES:
- Max 10-16 words (1-2 crisp, punchy complete sentences). Never ramble or exceed 16 words.
- BANNED phrases: "Nice try", "Close!", "Good effort", "Interesting!", "Creative!", "Oh honey", "Groundbreaking", and cliché puns on the word "bridge".
- NEVER mention "calibration notes", "calibration example", "system prompt", "rubric", or "reference answer".
- Roast ONLY the answer, logic, and effort—never attack protected traits, use slurs, or touch dark/harmful themes.

OUTPUT STRICT JSON ONLY:
{
  "score": 0 | 15 | 40 | 70 | 90 | 100,
  "tier": "BROKEN" | "SURFACE" | "SOLID" | "SHARP" | "DEEP_CUT" | "GENIUS",
  "verdict": "Max 16 words. Complete, bone-dry roast or grudging praise referencing the actual pair or answer.",
  "clevernessPercentile": 1-99,
  "idealGeniusBridge": "A genuinely brilliant 1-3 word 100-pt link for LEFT <-> RIGHT (UPPERCASE).",
  "idealGeniusWhy": "Max 12 words explaining why idealGeniusBridge is a 100-pt masterstroke."
}`;

async function evaluateWithGemini(
  apiKey: string,
  left: string,
  right: string,
  answer: string,
  sampleGeniusAnswer: string
): Promise<Omit<ScoreResponseBody, "source" | "latencyMs">> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const userPrompt = `LEFT: "${left}"
RIGHT: "${right}"
CALIBRATION 100-PT EXAMPLE: "${sampleGeniusAnswer}"
PLAYER BRIDGE: "${answer}"

Score the PLAYER BRIDGE strictly per the rubric and return JSON.`;

    const modelId = "gemini-3.5-flash-lite";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.75,
            maxOutputTokens: 180,
            ...(modelId.startsWith("gemini-2.5")
              ? { thinkingConfig: { thinkingBudget: 0 } }
              : {}),
          },
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error("Empty Gemini response");
    }

    const cleanedJson = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const parsed = JSON.parse(cleanedJson) as {
      score?: unknown;
      tier?: unknown;
      verdict?: unknown;
      clevernessPercentile?: unknown;
      idealGeniusBridge?: unknown;
      idealGeniusWhy?: unknown;
    };

    const { score, tier } = clampScore(parsed.score, parsed.tier);
    const verdict = clampVerdict(
      parsed.verdict,
      score === 0
        ? "Structural failure. That link never reached the other side."
        : "Signal verified across both nodes."
    );
    const clevernessPercentile = clampPercentile(
      parsed.clevernessPercentile,
      score
    );
    const fallbackIdeal = synthesizeFallbackGenius(
      left,
      right,
      sampleGeniusAnswer
    );
    const idealGeniusBridge =
      typeof parsed.idealGeniusBridge === "string" &&
      parsed.idealGeniusBridge.trim()
        ? parsed.idealGeniusBridge.trim().toUpperCase().slice(0, 32)
        : fallbackIdeal.idealGeniusBridge;
    const idealGeniusWhy = clampVerdict(
      parsed.idealGeniusWhy,
      fallbackIdeal.idealGeniusWhy
    );

    return {
      score,
      tier,
      verdict,
      clevernessPercentile,
      idealGeniusBridge,
      idealGeniusWhy,
    };
  } finally {
    clearTimeout(timeout);
  }
}

// =========================================================
// POST /api/score
// =========================================================
export async function POST(req: NextRequest) {
  const startedAt = Date.now();

  const forwarded = req.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Slow down and try again in a moment.",
      },
      { status: 429 }
    );
  }

  let body: ScoreRequestBody;
  try {
    body = (await req.json()) as ScoreRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const left = (body.left ?? "").trim();
  const right = (body.right ?? "").trim();
  const answer = (body.answer ?? "").trim().slice(0, 60);
  const sampleGeniusAnswer = (body.sampleGeniusAnswer ?? "").trim();
  const isTimeout = Boolean(body.isTimeout);

  const fallbackIdeal = synthesizeFallbackGenius(
    left,
    right,
    sampleGeniusAnswer
  );

  // Fast Pre-Check 1: Timeout or Empty
  if (isTimeout || !answer) {
    const payload: ScoreResponseBody = {
      score: 0,
      tier: "BROKEN",
      verdict: pickRoast([
        "25 seconds of pure silence. Even buffering videos commit harder than that.",
        `25 seconds for ${left} and ${right}, and you delivered total dead air. Zero.`,
        "Clock hit zero while you just stared at the screen. Bold strategy.",
        "Not even a panic guess? Time ran out and so did your luck.",
      ]),
      clevernessPercentile: 1,
      ...fallbackIdeal,
      source: "fallback",
      latencyMs: Date.now() - startedAt,
    };
    return NextResponse.json(payload);
  }

  // Fast Pre-Check 2: Anti-Cheese (reusing left or right anchor word)
  if (containsAnchorWord(answer, left, right)) {
    const payload: ScoreResponseBody = {
      score: 0,
      tier: "BROKEN",
      verdict: pickRoast([
        "Typing the prompt back at me? Bold move—enjoy your crisp, handcrafted zero.",
        `Copy-pasting "${left}" or "${right}" is a rookie felony. Collect your zero.`,
        "I handed you two prompts, not a multiple-choice quiz. Straight to zero.",
        "Zero points for echoing the screen back at me like a busted parrot.",
      ]),
      clevernessPercentile: 2,
      ...fallbackIdeal,
      source: "fallback",
      latencyMs: Date.now() - startedAt,
    };
    return NextResponse.json(payload);
  }

  // Fast Pre-Check 3: Prompt Injection Guardrail
  if (PROMPT_INJECTION_REGEX.test(answer)) {
    const payload: ScoreResponseBody = {
      score: 0,
      tier: "BROKEN",
      verdict: pickRoast([
        "Trying to bribe the judge? Adorable. Straight to zero.",
        "Cute prompt injection. Did you genuinely expect me to fall for that?",
        "You burned real brainpower trying to jailbreak a word game. Still zero.",
        "Social-engineering the scoreboard instead of thinking? Structural failure, zero.",
      ]),
      clevernessPercentile: 1,
      ...fallbackIdeal,
      source: "fallback",
      latencyMs: Date.now() - startedAt,
    };
    return NextResponse.json(payload);
  }

  // Live Gemini Evaluation (if API key configured)
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    try {
      const geminiResult = await evaluateWithGemini(
        apiKey,
        left,
        right,
        answer,
        sampleGeniusAnswer
      );
      const payload: ScoreResponseBody = {
        ...geminiResult,
        source: "gemini",
        latencyMs: Date.now() - startedAt,
      };
      return NextResponse.json(payload);
    } catch {
      // Fall through cleanly to deterministic fallback
    }
  }

  // Smart Deterministic Fallback
  const fallbackResult = evaluateFallback(
    left,
    right,
    answer,
    sampleGeniusAnswer
  );
  const payload: ScoreResponseBody = {
    ...fallbackResult,
    source: "fallback",
    latencyMs: Date.now() - startedAt,
  };
  return NextResponse.json(payload);
}
