import type { SignalTier } from "@/lib/signals";
import type { ThemeCategoryId } from "@/lib/themes";
import type { BridgePair } from "@/data/pairs";
import type { RoundResult } from "@/components/ActivePlayStage";

export interface DuelSpan {
  left: string;
  right: string;
  hostAnswer?: string;
  hostScore?: 0 | 15 | 40 | 70 | 90 | 100;
  hostTier?: SignalTier;
  hostVerdict?: string;
}

export interface DuelPayload {
  hostName: string;
  category: ThemeCategoryId;
  hasHostScores: boolean;
  spans: DuelSpan[];
}

const HOST_NAME_KEY = "bridge_host_name";

const VALID_TIERS: SignalTier[] = [
  "BROKEN",
  "SURFACE",
  "SOLID",
  "SHARP",
  "DEEP_CUT",
  "GENIUS",
];

const VALID_THEMES: ThemeCategoryId[] = [
  "daily",
  "tech",
  "pop",
  "science",
  "food",
  "chaos",
];

const TIER_TO_SCORE: Record<SignalTier, 0 | 15 | 40 | 70 | 90 | 100> = {
  BROKEN: 0,
  SURFACE: 15,
  SOLID: 40,
  SHARP: 70,
  DEEP_CUT: 90,
  GENIUS: 100,
};

const TIER_TO_SHORT: Record<SignalTier, number> = {
  BROKEN: 0,
  SURFACE: 1,
  SOLID: 2,
  SHARP: 3,
  DEEP_CUT: 4,
  GENIUS: 5,
};

function toUrlSafeBase64(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromUrlSafeBase64(b64: string): string {
  const normalized = b64.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes a completed run OR a custom multi-pair challenge (1, 3, or 5 pairs)
 * into a compact URL-safe Base64 string for `?duel=...`.
 */
export function encodeDuelPayload(payload: DuelPayload): string {
  const compact = {
    h: payload.hostName.trim().slice(0, 18).toUpperCase() || "PLAYER",
    c: payload.category,
    s: payload.spans.slice(0, 5).map((sp) => {
      const left = sp.left.trim().slice(0, 24).toUpperCase();
      const right = sp.right.trim().slice(0, 24).toUpperCase();
      if (sp.hostTier !== undefined) {
        return [
          left,
          right,
          (sp.hostAnswer ?? "").trim().slice(0, 36).toUpperCase(),
          TIER_TO_SHORT[sp.hostTier] ?? 0,
        ];
      }
      return [left, right];
    }),
  };
  return toUrlSafeBase64(JSON.stringify(compact));
}

function parseObjectSpan(rec: Record<string, unknown>): DuelSpan | null {
  const left = String(rec.left ?? rec.l ?? "")
    .trim()
    .slice(0, 24)
    .toUpperCase();
  const right = String(rec.right ?? rec.r ?? "")
    .trim()
    .slice(0, 24)
    .toUpperCase();
  if (!left || !right) return null;

  const hasTier = typeof rec.hostTier === "string" && VALID_TIERS.includes(rec.hostTier as SignalTier);
  const hasScore = typeof rec.hostScore === "number";

  if (hasTier || hasScore) {
    const hostTier: SignalTier = hasTier
      ? (rec.hostTier as SignalTier)
      : (Object.entries(TIER_TO_SCORE).find(([, s]) => s === rec.hostScore)?.[0] as SignalTier) ?? "BROKEN";
    const hostAnswer = String(rec.hostAnswer ?? "").trim().slice(0, 36).toUpperCase();
    const hostVerdict =
      typeof rec.hostVerdict === "string" ? rec.hostVerdict.trim().slice(0, 140) : undefined;
    return {
      left,
      right,
      hostAnswer,
      hostScore: TIER_TO_SCORE[hostTier],
      hostTier,
      ...(hostVerdict ? { hostVerdict } : {}),
    };
  }

  return { left, right };
}

/**
 * Decodes `?duel=...` cleanly with strict validation and backward compatibility
 * for older single-pair payloads; returns null if malformed.
 */
export function decodeDuelPayload(raw: string | null | undefined): DuelPayload | null {
  if (!raw || raw.length > 4000) return null;
  try {
    const json = fromUrlSafeBase64(raw.trim());
    const parsed = JSON.parse(json) as Record<string, unknown>;

    const rawHost =
      typeof parsed.h === "string"
        ? parsed.h
        : typeof parsed.hostName === "string"
          ? parsed.hostName
          : typeof parsed.from === "string"
            ? parsed.from
            : "A FRIEND";
    const hostName = rawHost.trim().slice(0, 18).toUpperCase() || "A FRIEND";

    const rawCat =
      typeof parsed.c === "string"
        ? parsed.c
        : typeof parsed.category === "string"
          ? parsed.category
          : "daily";
    const category: ThemeCategoryId = VALID_THEMES.includes(rawCat as ThemeCategoryId)
      ? (rawCat as ThemeCategoryId)
      : "daily";

    const spans: DuelSpan[] = [];

    if (Array.isArray(parsed.s)) {
      for (const item of parsed.s.slice(0, 5)) {
        if (!Array.isArray(item) || item.length < 2) return null;
        const left = String(item[0] ?? "").trim().slice(0, 24).toUpperCase();
        const right = String(item[1] ?? "").trim().slice(0, 24).toUpperCase();
        if (!left || !right) return null;

        if (item.length >= 4) {
          const hostAnswer = String(item[2] ?? "").trim().slice(0, 36).toUpperCase();
          const tierIdx = Number(item[3]);
          const hostTier =
            Number.isInteger(tierIdx) && tierIdx >= 0 && tierIdx < VALID_TIERS.length
              ? VALID_TIERS[tierIdx]
              : "BROKEN";
          spans.push({
            left,
            right,
            hostAnswer,
            hostScore: TIER_TO_SCORE[hostTier],
            hostTier,
          });
        } else {
          spans.push({ left, right });
        }
      }
    } else if (Array.isArray(parsed.spans) || Array.isArray(parsed.pairs)) {
      const list = Array.isArray(parsed.spans)
        ? parsed.spans
        : (parsed.pairs as unknown[]);
      for (const item of list.slice(0, 5)) {
        if (!item || typeof item !== "object") return null;
        const parsedSpan = parseObjectSpan(item as Record<string, unknown>);
        if (!parsedSpan) return null;
        spans.push(parsedSpan);
      }
    } else {
      // Backward compatibility: older single-pair object normalized into 1-item array
      const single = parseObjectSpan(parsed);
      if (single) {
        spans.push(single);
      }
    }

    if (spans.length === 0) return null;

    const hasHostScores = spans.some((sp) => typeof sp.hostScore === "number");
    return { hostName, category, hasHostScores, spans };
  } catch {
    return null;
  }
}

export function buildCustomDuelPayload(
  hostName: string,
  pairs: Array<{ left: string; right: string }>
): DuelPayload {
  return {
    hostName: hostName.trim().slice(0, 18).toUpperCase() || "PLAYER",
    category: "daily",
    hasHostScores: false,
    spans: pairs.slice(0, 5).map((p) => ({
      left: p.left.trim().slice(0, 24).toUpperCase(),
      right: p.right.trim().slice(0, 24).toUpperCase(),
    })),
  };
}

export function buildDuelPayloadFromResults(
  hostName: string,
  category: ThemeCategoryId,
  results: RoundResult[]
): DuelPayload {
  return {
    hostName: hostName.trim().slice(0, 18).toUpperCase() || "PLAYER",
    category,
    hasHostScores: true,
    spans: results.slice(0, 5).map((r) => ({
      left: r.pair.left,
      right: r.pair.right,
      hostAnswer: r.answer || "TIME OUT",
      hostScore: r.score,
      hostTier: r.tier,
    })),
  };
}

export function duelPayloadToPairs(duel: DuelPayload): BridgePair[] {
  return duel.spans.map((sp, idx) => ({
    id: `duel-${idx + 1}-${sp.left}-${sp.right}`,
    left: sp.left,
    right: sp.right,
    packId: duel.category,
    category: duel.category,
    difficulty: Math.min(5, idx + 1) as 1 | 2 | 3 | 4 | 5,
    sampleGeniusAnswer: "",
    sampleGeniusWhy: "",
  }));
}

export function getSavedHostName(): string {
  if (typeof window === "undefined") return "PLAYER";
  try {
    return window.localStorage.getItem(HOST_NAME_KEY)?.trim() || "PLAYER";
  } catch {
    return "PLAYER";
  }
}

export function saveHostName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    const cleaned = name.trim().slice(0, 18).toUpperCase();
    if (cleaned) {
      window.localStorage.setItem(HOST_NAME_KEY, cleaned);
    }
  } catch {
    // ignore
  }
}
