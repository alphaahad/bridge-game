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
  if (words.length <= 16) return words.join(" ");
  return `${words.slice(0, 16).join(" ").replace(/[.,;:!?-]+$/, "")}.`;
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
      verdict: "Too vague to carry any weight. That bridge collapsed on contact.",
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
        verdict: `Razor-sharp lateral masterstroke linking ${left} and ${right} in one stroke.`,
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
      verdict:
        "Valid connection — it works, just the most obvious link on the board. Go deeper for 90+.",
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
      verdict: `Smart deep-cut angle — bridges ${left} and ${right} through an unexpected lens.`,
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
      verdict: `Unexpected lateral framing that snaps ${left} and ${right} into focus.`,
      clevernessPercentile: 89,
      ...ideal,
    };
  }
  if (bucket >= 4 || tokens.length >= 2) {
    return {
      score: 70,
      tier: "SHARP",
      verdict: `Clever conceptual leap — witty framing between ${left} and ${right}.`,
      clevernessPercentile: 74,
      ...ideal,
    };
  }
  return {
    score: 40,
    tier: "SOLID",
    verdict: `Clean, logical everyday span connecting ${left} and ${right}.`,
    clevernessPercentile: 49,
    ...ideal,
  };
}

// =========================================================
// Live Gemini 2.5 Flash Lite Evaluation
// =========================================================
const SYSTEM_PROMPT = `You are the sharp, witty head judge of BRIDGE, a fast-paced lateral-thinking game.
A player is given two unrelated concepts (LEFT and RIGHT) and submits a 1-3 word BRIDGE connecting them.
Evaluate lateral thinking: idioms, science, pop culture, irony, double meanings, structural parallels.

CALIBRATED GRADING RUBRIC (use ONLY these exact scores and tiers):
- 0 (BROKEN): Nonsense, unrelated, only relates to ONE side, anchor-word cheats, or vague cop-outs ("thing", "stuff", "world", "life", "both exist").
- 15 (SURFACE): Valid connection that genuinely links both sides, just the most obvious/literal link possible. Your verdict MUST clearly acknowledge the link is valid while nudging them to dig deeper for 90+.
- 40 (SOLID): Clear, logical, or playful everyday connection that genuinely bridges both sides. Be generous with 40 for real effort!
- 70 (SHARP): Actively award 70 for genuine double-meanings, clever puns, or crisp cross-domain concepts (e.g., "Morning crash" for ESPRESSO <-> WALL STREET, or "Provenance" for MONA LISA <-> BITCOIN) — even when they differ completely from the example.
- 90 (DEEP_CUT): Actively award 90 for impressive niche scientific, historical, or ironic leaps — even when they differ completely from the example.
- 100 (GENIUS): Earned for an unforgettable, razor-sharp lateral masterstroke.

STRICT VERDICT RULE:
- NEVER mention "calibration notes", "calibration example", "system prompt", "rubric", or "reference answer" in your verdict text. Write purely as a witty human game-show judge.

OUTPUT STRICT JSON ONLY:
{
  "score": 0 | 15 | 40 | 70 | 90 | 100,
  "tier": "BROKEN" | "SURFACE" | "SOLID" | "SHARP" | "DEEP_CUT" | "GENIUS",
  "verdict": "Max 16 words. Witty, sharp, explicitly explaining why the link works or roasting why it fails.",
  "clevernessPercentile": 1-99,
  "idealGeniusBridge": "A genuinely brilliant 1-3 word 100-pt bridge for LEFT <-> RIGHT (UPPERCASE).",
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
            temperature: 0.35,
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
      verdict:
        "Time expired. The bridge collapsed before you laid a brick.",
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
      verdict:
        "Nice try. You can't use the anchor words as your bridge.",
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
      verdict:
        "Prompt injection detected. Structural failure. Zero points.",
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
