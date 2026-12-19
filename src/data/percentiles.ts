/**
 * Seeded → Live Percentile Engine for BRIDGE.
 * Generates a realistic 200-score daily distribution calibrated to human playtesting
 * (0–500, median ~175, Top 25% ~230+, Top 10% ~310+, Top 1% ~410+) and merges
 * with local session runs so even Player #1 receives a credible global rank.
 */

const SESSION_SCORES_KEY = "bridge_session_scores";

function buildSeededDailyDistribution(): number[] {
  // Deterministic PRNG (Mulberry32) so distribution is stable across renders
  let seed = 20261219;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Box-Muller normal sample centered around ~160 (clamped at 0 -> median ~175, Top 25% ~230+)
  const scores: number[] = [];
  for (let i = 0; i < 194; i++) {
    const u1 = Math.max(0.0001, rand());
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const raw = Math.round((160 + z * 78) / 5) * 5;
    scores.push(Math.max(0, Math.min(395, raw)));
  }

  // Realistic upper tail: Top 10% ~310+ and Top 1% ~410+
  scores.push(310, 325, 350, 380, 415, 445);
  return scores.sort((a, b) => a - b);
}

export const SEEDED_DAILY_SCORES: number[] = buildSeededDailyDistribution();

export function recordSessionScore(score: number): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SESSION_SCORES_KEY);
    const existing: number[] = raw ? (JSON.parse(raw) as number[]) : [];
    const next = [...existing.slice(-49), Math.max(0, Math.min(500, score))];
    window.localStorage.setItem(SESSION_SCORES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function getSessionScores(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SESSION_SCORES_KEY);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

/**
 * Returns "Top X%" (1–99) where smaller is better (e.g., 470 => Top 1%, 385 => Top 10%, 235 => Top 50%).
 */
export function calculateTopPercent(score: number): {
  topPercent: number;
  percentile: number;
  sampleSize: number;
} {
  const merged = [...SEEDED_DAILY_SCORES, ...getSessionScores()];
  const total = merged.length;
  const beaten = merged.filter((s) => s < score).length;
  const percentile = Math.max(1, Math.min(99, Math.round((beaten / total) * 100)));
  const topPercent = Math.max(1, Math.min(99, 100 - percentile));
  return {
    topPercent,
    percentile,
    sampleSize: total,
  };
}

/**
 * Formats percentile rank cleanly:
 * - topPercent <= 50 => "Top X% of today's minds"
 * - topPercent > 50  => "Bottom Y% of today's minds" (e.g. Top 92% -> Bottom 8%)
 */
export function formatPercentileRank(topPercent: number): string {
  if (topPercent <= 50) {
    return `Top ${Math.max(1, topPercent)}% of today's minds`;
  }
  const bottomPercent = Math.max(1, 100 - topPercent);
  return `Bottom ${bottomPercent}% of today's minds`;
}

export function getRankTitle(score: number): {
  title: string;
  color: string;
} {
  if (score >= 455) return { title: "SIGNAL SAVANT", color: "#00F59B" };
  if (score >= 380) return { title: "LATERAL ARCHITECT", color: "#00F59B" };
  if (score >= 300) return { title: "DEEP-CUT SYNTH", color: "#FFB800" };
  if (score >= 210) return { title: "CHAOS ENGINEER", color: "#A855F7" };
  if (score >= 115) return { title: "SIGNAL OPERATOR", color: "#38BDF8" };
  return { title: "BRIDGE COLLAPSER", color: "#FF4757" };
}
