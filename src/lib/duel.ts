import type { SignalTier } from "@/lib/signals";
import type { ThemeCategoryId } from "@/lib/themes";
import type { BridgePair } from "@/data/pairs";
import type { RoundResult } from "@/components/ActivePlayStage";

export interface DuelSpan {
  left: string;
  right: string;
  hostAnswer: string;
  hostScore: 0 | 15 | 40 | 70 | 90 | 100;
  hostTier: SignalTier;
}

export interface DuelPayload {
  hostName: string;
  category: ThemeCategoryId;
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
 * Encodes a completed run into a compact URL-safe Base64 string for `?duel=...`.
 */
export function encodeDuelPayload(payload: DuelPayload): string {
  const compact = {
    h: payload.hostName.trim().slice(0, 18).toUpperCase() || "PLAYER",
    c: payload.category,
    s: payload.spans.slice(0, 5).map((sp) => [
      sp.left.trim().slice(0, 24).toUpperCase(),
      sp.right.trim().slice(0, 24).toUpperCase(),
      sp.hostAnswer.trim().slice(0, 36).toUpperCase(),
      TIER_TO_SHORT[sp.hostTier] ?? 0,
    ]),
  };
  return toUrlSafeBase64(JSON.stringify(compact));
}

/**
 * Decodes `?duel=...` cleanly with strict validation; returns null if malformed.
 */
export function decodeDuelPayload(raw: string | null | undefined): DuelPayload | null {
  if (!raw || raw.length > 3000) return null;
  try {
    const json = fromUrlSafeBase64(raw.trim());
    const parsed = JSON.parse(json) as {
      h?: unknown;
      c?: unknown;
      s?: unknown;
      hostName?: unknown;
      category?: unknown;
      spans?: unknown;
    };

    const rawHost =
      typeof parsed.h === "string"
        ? parsed.h
        : typeof parsed.hostName === "string"
          ? parsed.hostName
          : "";
    const hostName = rawHost.trim().slice(0, 18).toUpperCase();
    if (!hostName) return null;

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
        if (!Array.isArray(item) || item.length < 4) return null;
        const left = String(item[0] ?? "").trim().slice(0, 24).toUpperCase();
        const right = String(item[1] ?? "").trim().slice(0, 24).toUpperCase();
        const hostAnswer = String(item[2] ?? "").trim().slice(0, 36).toUpperCase();
        const tierIdx = Number(item[3]);
        if (!left || !right) return null;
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
      }
    } else if (Array.isArray(parsed.spans)) {
      for (const item of parsed.spans.slice(0, 5)) {
        if (!item || typeof item !== "object") return null;
        const rec = item as Record<string, unknown>;
        const left = String(rec.left ?? "").trim().slice(0, 24).toUpperCase();
        const right = String(rec.right ?? "").trim().slice(0, 24).toUpperCase();
        const hostAnswer = String(rec.hostAnswer ?? "").trim().slice(0, 36).toUpperCase();
        const rawTier = String(rec.hostTier ?? "BROKEN") as SignalTier;
        if (!left || !right) return null;
        const hostTier = VALID_TIERS.includes(rawTier) ? rawTier : "BROKEN";
        spans.push({
          left,
          right,
          hostAnswer,
          hostScore: TIER_TO_SCORE[hostTier],
          hostTier,
        });
      }
    }

    if (spans.length === 0) return null;

    return { hostName, category, spans };
  } catch {
    return null;
  }
}

export function buildDuelPayloadFromResults(
  hostName: string,
  category: ThemeCategoryId,
  results: RoundResult[]
): DuelPayload {
  return {
    hostName: hostName.trim().slice(0, 18).toUpperCase() || "PLAYER",
    category,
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
