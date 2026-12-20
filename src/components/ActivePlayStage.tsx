"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SignalBridge, type BridgeState } from "@/components/SignalBridge";
import { type BridgePack, type BridgePair } from "@/data/pairs";
import { drawRandomPair, pairHash } from "@/data/conceptBank";
import { SIGNAL_TIERS, type SignalTier } from "@/lib/signals";
import { ARCADE_THEMES, type ThemeCategoryId } from "@/lib/themes";
import { soundEngine } from "@/lib/sound";
import { telemetry } from "@/lib/telemetry";
import type { DuelPayload } from "@/lib/duel";
import type { ScoreResponseBody } from "@/app/api/score/route";

export interface RoundResult {
  pair: BridgePair;
  answer: string;
  isTimeout: boolean;
  score: 0 | 15 | 40 | 70 | 90 | 100;
  tier: SignalTier;
  verdict: string;
  clevernessPercentile: number;
  idealGeniusBridge: string;
  idealGeniusWhy: string;
  timeTakenMs: number;
  source: "gemini" | "fallback";
  latencyMs?: number;
}

export type PlayMode =
  | "standard"
  | "endless"
  | "redeem"
  | "custom_duel"
  | "ghost_duel";

interface ActivePlayStageProps {
  pack: BridgePack;
  pairs: BridgePair[];
  playMode?: PlayMode;
  ghostDuel?: DuelPayload | null;
  hasPass?: boolean;
  paused?: boolean;
  onThemeChange?: (theme: ThemeCategoryId) => void;
  onOpenPaywall?: () => void;
  onExit: () => void;
  onRunComplete?: (results: RoundResult[], totalScore: number) => void;
  onRedeemComplete?: (result: RoundResult) => void;
}

const ROUND_DURATION_MS = 25_000;
const URGENT_THRESHOLD_S = 5;

function normalizeForCheck(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function reusesAnchor(answer: string, left: string, right: string): boolean {
  const norm = normalizeForCheck(answer);
  if (!norm) return false;
  const anchors = [normalizeForCheck(left), normalizeForCheck(right)].filter(
    Boolean
  );
  for (const anchor of anchors) {
    const fullRe = new RegExp(`(^|\\s|-)${escapeRegExp(anchor)}($|\\s|-)`, "i");
    if (fullRe.test(norm)) return true;
    const tokens = anchor.split(/[\s-]+/).filter((t) => t.length >= 3);
    for (const token of tokens) {
      const tokRe = new RegExp(`(^|\\s|-)${escapeRegExp(token)}($|\\s|-)`, "i");
      if (tokRe.test(norm)) return true;
    }
  }
  return false;
}

function getTierIcon(tier: SignalTier): string {
  switch (tier) {
    case "GENIUS":
      return "✦";
    case "DEEP_CUT":
      return "⚡";
    case "SHARP":
      return "◆";
    case "SOLID":
      return "●";
    case "SURFACE":
      return "▪";
    case "BROKEN":
      return "✕";
  }
}

export function ActivePlayStage({
  pack,
  pairs,
  playMode = "standard",
  ghostDuel = null,
  hasPass = false,
  paused = false,
  onThemeChange,
  onOpenPaywall,
  onExit,
  onRunComplete,
  onRedeemComplete,
}: ActivePlayStageProps) {
  const isEndless = playMode === "endless";
  const isRedeem = playMode === "redeem";
  const isCustomDuel = playMode === "custom_duel";
  const isGhostDuel = playMode === "ghost_duel" && Boolean(ghostDuel);

  const seenHashesRef = useRef<Set<string>>(
    new Set(pairs.map((p) => pairHash(p.left, p.right)))
  );
  const usedEndlessWordsRef = useRef<Set<string>>(
    new Set(pairs.flatMap((p) => [p.left, p.right]))
  );
  const [livePairs, setLivePairs] = useState<BridgePair[]>(pairs);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<"playing" | "evaluating" | "reveal">(
    "playing"
  );
  const [inputValue, setInputValue] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const [results, setResults] = useState<RoundResult[]>([]);
  const [currentReveal, setCurrentReveal] = useState<RoundResult | null>(null);
  const [submittedWord, setSubmittedWord] = useState<string | undefined>(
    undefined
  );

  // Smooth 25-second countdown state
  const [msLeft, setMsLeft] = useState(ROUND_DURATION_MS);
  const roundStartRef = useRef<number>(0);
  const msLeftRef = useRef<number>(ROUND_DURATION_MS);
  const submittingRef = useRef<boolean>(false);
  const revealTimestampRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const advanceBtnRef = useRef<HTMLButtonElement>(null);

  const currentPair = livePairs[roundIndex] ?? livePairs[0];
  const currentTheme = ARCADE_THEMES[currentPair.category] ?? ARCADE_THEMES.daily;
  const totalScore = results.reduce((sum, r) => sum + r.score, 0);
  const endlessStreak = results.filter((r) => r.score > 0).length;
  const endlessBroken =
    isEndless && phase === "reveal" && currentReveal?.tier === "BROKEN";

  const words = inputValue
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const wordCount = words.length;

  const secondsLeft = Math.ceil(msLeft / 1000);
  const progressPct = Math.max(
    0,
    Math.min(100, (msLeft / ROUND_DURATION_MS) * 100)
  );
  const isUrgent =
    phase === "playing" && msLeft <= URGENT_THRESHOLD_S * 1000 && msLeft > 0;

  // Dynamically shift global board theme when active pair category changes
  useEffect(() => {
    onThemeChange?.(currentPair.category);
  }, [currentPair.category, onThemeChange]);

  // Log run_started once on mount
  useEffect(() => {
    telemetry.track("run_started", {
      packId: pack.id,
      packCode: pack.code,
      playMode,
      pairCount: isEndless ? 126756 : pairs.length,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerValidationWarning = useCallback(
    (msg: string, reason: string) => {
      setValidationError(msg);
      setShakeKey((k) => k + 1);
      soundEngine.playValidationError();
      telemetry.track("guardrail_triggered", {
        layer: "client",
        reason,
        pairId: currentPair.id,
      });
    },
    [currentPair.id]
  );

  const submitAnswer = useCallback(
    async (rawAnswer: string, isTimeout: boolean) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      soundEngine.stopRoundBeat();

      const timeTakenMs = Math.min(
        ROUND_DURATION_MS,
        Math.max(0, Date.now() - roundStartRef.current)
      );
      const trimmed = rawAnswer.trim();

      setValidationError(null);
      setSubmittedWord(isTimeout ? "TIME OUT" : trimmed.toUpperCase());
      setPhase("evaluating");

      telemetry.track("span_submitted", {
        pairId: currentPair.id,
        category: currentPair.category,
        round: roundIndex + 1,
        isTimeout,
        wordCount: trimmed ? trimmed.split(/\s+/).length : 0,
        timeTakenMs,
      });

      if (!isTimeout) {
        soundEngine.playSubmitWhoosh();
      }

      const fetchStart = Date.now();
      let apiData: ScoreResponseBody;

      try {
        const res = await fetch("/api/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            left: currentPair.left,
            right: currentPair.right,
            answer: isTimeout ? "" : trimmed,
            sampleGeniusAnswer: currentPair.sampleGeniusAnswer,
            timeTakenMs,
            isTimeout,
          }),
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        apiData = (await res.json()) as ScoreResponseBody;
      } catch {
        apiData = {
          score: isTimeout ? 0 : 40,
          tier: isTimeout ? "BROKEN" : "SOLID",
          verdict: isTimeout
            ? "Time expired. The bridge collapsed before you laid a brick."
            : "Signal verified on local backup relay.",
          clevernessPercentile: isTimeout ? 1 : 50,
          idealGeniusBridge:
            currentPair.sampleGeniusAnswer || "HIDDEN ENTROPY",
          idealGeniusWhy:
            currentPair.sampleGeniusWhy ||
            `Unexpected conceptual parallel between ${currentPair.left} and ${currentPair.right}.`,
          source: "fallback",
          latencyMs: Date.now() - fetchStart,
        };
      }

      if (
        isTimeout ||
        apiData.verdict.toLowerCase().includes("prompt injection") ||
        apiData.verdict.toLowerCase().includes("anchor words")
      ) {
        telemetry.track("guardrail_triggered", {
          layer: "server",
          reason: isTimeout ? "timeout" : "anti_cheese_or_injection",
          pairId: currentPair.id,
        });
      }

      telemetry.track("span_scored", {
        pairId: currentPair.id,
        category: currentPair.category,
        score: apiData.score,
        tier: apiData.tier,
        source: apiData.source,
        latencyMs: apiData.latencyMs,
        estCostUsd: apiData.source === "gemini" ? 0.0001 : 0.0,
      });

      // Ensure at least 360ms of pixel energy sweep on fast fallback responses
      const elapsed = Date.now() - fetchStart;
      const minSweepMs = isTimeout ? 160 : 380;
      if (elapsed < minSweepMs) {
        await new Promise((resolve) =>
          setTimeout(resolve, minSweepMs - elapsed)
        );
      }

      const roundResult: RoundResult = {
        pair: currentPair,
        answer: isTimeout ? "" : trimmed.toUpperCase(),
        isTimeout,
        score: apiData.score,
        tier: apiData.tier,
        verdict: apiData.verdict,
        clevernessPercentile: apiData.clevernessPercentile,
        idealGeniusBridge:
          currentPair.sampleGeniusAnswer || apiData.idealGeniusBridge,
        idealGeniusWhy: currentPair.sampleGeniusWhy || apiData.idealGeniusWhy,
        timeTakenMs,
        source: apiData.source,
        latencyMs: apiData.latencyMs,
      };

      setCurrentReveal(roundResult);
      setResults((prev) => [...prev, roundResult]);
      revealTimestampRef.current = Date.now();
      setPhase("reveal");
      soundEngine.playTierReveal(roundResult.tier);
    },
    [currentPair, roundIndex]
  );

  // Start / pause / resume timer + Kahoot-style escalating beat on each playing round
  useEffect(() => {
    if (phase !== "playing" || paused) {
      soundEngine.stopRoundBeat();
      return;
    }

    submittingRef.current = false;
    // Resume cleanly from remaining msLeftRef (full 25s on fresh round, preserved ms on unpause)
    const remainingAtResume =
      msLeftRef.current > 0 ? msLeftRef.current : ROUND_DURATION_MS;
    roundStartRef.current =
      Date.now() - (ROUND_DURATION_MS - remainingAtResume);

    const focusTimer = window.setTimeout(() => {
      const isDesktopFinePointer =
        typeof window !== "undefined" &&
        (window.matchMedia?.("(pointer: fine)")?.matches ||
          window.innerWidth >= 1024);
      if (isDesktopFinePointer || roundIndex === 0) {
        inputRef.current?.focus({ preventScroll: true });
      } else {
        inputRef.current?.focus({ preventScroll: true });
      }
    }, 35);

    soundEngine.startRoundBeat(() => msLeftRef.current / 1000);

    const tick = window.setInterval(() => {
      const elapsed = Date.now() - roundStartRef.current;
      const remaining = Math.max(0, ROUND_DURATION_MS - elapsed);
      msLeftRef.current = remaining;
      setMsLeft(remaining);

      if (remaining <= 0) {
        window.clearInterval(tick);
        void submitAnswer("", true);
      }
    }, 50);

    return () => {
      window.clearTimeout(focusTimer);
      window.clearInterval(tick);
      soundEngine.stopRoundBeat();
    };
  }, [phase, roundIndex, paused, submitAnswer]);

  useEffect(() => {
    return () => {
      soundEngine.stopRoundBeat();
    };
  }, []);

  const handleAdvance = useCallback(() => {
    if (phase !== "reveal" || !currentReveal) return;

    if (isRedeem) {
      onRedeemComplete?.(currentReveal);
      return;
    }

    if (isCustomDuel) {
      onRunComplete?.(results, totalScore);
      return;
    }

    if (isEndless) {
      if (currentReveal.tier === "BROKEN") {
        onRunComplete?.(results, totalScore);
        return;
      }
      // Dynamically append another unseen procedural pair with deduplicated words
      if (usedEndlessWordsRef.current.size > 460) {
        usedEndlessWordsRef.current.clear();
      }
      const nextPair = drawRandomPair(
        "mix",
        seenHashesRef.current,
        usedEndlessWordsRef.current
      );
      setLivePairs((prev) => [...prev, nextPair]);
      setRoundIndex((i) => i + 1);
      setInputValue("");
      setValidationError(null);
      setSubmittedWord(undefined);
      setCurrentReveal(null);
      msLeftRef.current = ROUND_DURATION_MS;
      setMsLeft(ROUND_DURATION_MS);
      setPhase("playing");
      return;
    }

    // Standard 5-span run
    if (roundIndex + 1 >= livePairs.length) {
      onRunComplete?.(results, totalScore);
      return;
    }

    setRoundIndex((i) => i + 1);
    setInputValue("");
    setValidationError(null);
    setSubmittedWord(undefined);
    setCurrentReveal(null);
    msLeftRef.current = ROUND_DURATION_MS;
    setMsLeft(ROUND_DURATION_MS);
    setPhase("playing");
  }, [
    phase,
    currentReveal,
    isRedeem,
    isCustomDuel,
    isEndless,
    roundIndex,
    livePairs.length,
    results,
    totalScore,
    onRedeemComplete,
    onRunComplete,
  ]);

  // Desktop speedflow: press Enter during reveal state to advance immediately (disabled when modal open)
  useEffect(() => {
    if (phase !== "reveal" || paused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      if (Date.now() - revealTimestampRef.current < 260) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        target.tagName === "BUTTON" &&
        target !== advanceBtnRef.current
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      window.setTimeout(() => handleAdvance(), 0);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [phase, paused, handleAdvance]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== "playing") return;

    const trimmed = inputValue.trim();
    if (!trimmed) {
      if (Date.now() - roundStartRef.current < 250) return;
      triggerValidationWarning("Type a 1–3 word bridge first.", "empty_input");
      return;
    }
    if (wordCount > 4) {
      triggerValidationWarning(
        "Too long — keep your bridge to 1–3 words.",
        "word_limit"
      );
      return;
    }
    if (reusesAnchor(trimmed, currentPair.left, currentPair.right)) {
      triggerValidationWarning(
        "Can't reuse either anchor word as your bridge.",
        "anchor_reuse"
      );
      return;
    }

    void submitAnswer(trimmed, false);
  };

  const bridgeState: BridgeState =
    phase === "playing"
      ? "idle"
      : phase === "evaluating"
        ? "evaluating"
        : currentReveal?.tier === "BROKEN"
          ? "broken"
          : "connected";

  const revealTierCfg = currentReveal ? SIGNAL_TIERS[currentReveal.tier] : null;
  const currentHostSpan =
    isGhostDuel && ghostDuel && ghostDuel.hasHostScores
      ? ghostDuel.spans[roundIndex] ?? null
      : null;
  const runningHostTotal =
    isGhostDuel && ghostDuel && ghostDuel.hasHostScores
      ? ghostDuel.spans
          .slice(0, results.length)
          .reduce((sum, sp) => sum + (sp.hostScore ?? 0), 0)
      : 0;
  const ghostLeadDiff = totalScore - runningHostTotal;

  const advanceLabel = isRedeem
    ? "SAVE RETRIED ROUND >>"
    : isCustomDuel
      ? "SEE FINAL SCORE >>"
      : isGhostDuel
        ? roundIndex + 1 >= livePairs.length
          ? "SEE DUEL RESULTS >>"
          : `NEXT DUEL ROUND (${roundIndex + 2}/${livePairs.length}) >>`
        : isEndless
          ? endlessBroken
            ? "RUSH ENDED • SEE SCORE >>"
            : `SURVIVED! NEXT (#${roundIndex + 2}) >>`
          : roundIndex + 1 >= livePairs.length
            ? "SEE FINAL SCORE >>"
            : "NEXT ROUND >>";

  return (
    <section
      aria-label="Active Span Stage"
      className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-start px-3 pt-2 pb-4 sm:px-4 sm:pt-3 lg:max-w-[680px] lg:pt-6 xl:max-w-[720px]"
    >
      <div className="flex flex-col gap-2">
        {/* ENDLESS RUSH SUDDEN DEATH SUBTITLE PILL */}
        {isEndless && (
          <div className="flex items-center justify-center border border-[#4D2480] bg-[#2B124C] px-2.5 py-1 font-pixel text-[7px] text-[#FF4757] uppercase sm:text-[8px]">
            SUDDEN DEATH • 1 BROKEN ENDS RUN
          </div>
        )}

        {/* TOP BAR: ROUND X/5 + Progress Pips + Running Score */}
        <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.stopRoundBeat();
                onExit();
              }}
              className="border border-[#4D2480] bg-[#2B124C] px-2 py-0.5 text-[10px] font-bold text-[#C4B5DC] transition-colors hover:border-[#6A32AD] hover:text-[#F8F5FF]"
              aria-label="Exit run"
            >
              ✕
            </button>
            <span className="font-pixel text-[8px] text-[#F8F5FF] uppercase sm:text-[9px]">
              {isEndless
                ? `♾️ RUSH #${roundIndex + 1}`
                : isRedeem
                  ? "🔄 RETRY"
                  : isCustomDuel
                    ? "⚔️ 1v1 DUEL"
                    : isGhostDuel
                      ? `⚔️ ROUND ${roundIndex + 1}/${livePairs.length}`
                      : `ROUND ${roundIndex + 1}/${livePairs.length}`}
            </span>
          </div>

          {/* 5 Progress Pips (Active pip = Matte Brass, completed = Tier color) */}
          {isEndless ? (
            <span className="border border-[#4D2480] bg-[#130722] px-2 py-0.5 font-pixel text-[8px] text-[#FF2E93]">
              STREAK {endlessStreak}
            </span>
          ) : !isRedeem && !isCustomDuel ? (
            <div
              className="flex items-center gap-1"
              aria-label="Round progress indicators"
            >
              {livePairs.map((p, idx) => {
                const completed = results[idx];
                const isCurrent = idx === roundIndex && !completed;
                const pillColor = completed
                  ? SIGNAL_TIERS[completed.tier].color
                  : isCurrent
                    ? "#FF2E93"
                    : "#4D2480";
                return (
                  <span
                    key={p.id}
                    className="h-2 w-4 transition-all duration-300 sm:w-5"
                    style={{
                      backgroundColor: pillColor,
                    }}
                  />
                );
              })}
            </div>
          ) : null}

          {/* Running Total Score */}
          <div className="font-pixel text-[9px] tabular-nums text-[#C4B5DC]">
            <strong className="text-[#F8F5FF]">{totalScore}</strong>
            {!isEndless && !isRedeem && !isCustomDuel
              ? `/${livePairs.length * 100}`
              : ""}
          </div>
        </div>

        {/* DRAINING 25-SECOND PROGRESS BAR (Subtle red glow ONLY in final 5s) */}
        <div className="flex items-center gap-2">
          <span className="hidden shrink-0 border border-[#4D2480] bg-[#130722] px-1.5 py-0.5 font-pixel text-[7px] text-[#C4B5DC] uppercase sm:inline-block">
            {currentTheme.label}
          </span>

          <div
            className={`relative h-2 flex-1 overflow-hidden border bg-[#130722] transition-colors ${
              isUrgent
                ? "animate-pulse border-[#FF4757]/80 shadow-[0_0_8px_rgba(255,77,94,0.4)]"
                : "border-[#3D1A69]"
            }`}
            role="progressbar"
            aria-label="Round timer"
            aria-valuemin={0}
            aria-valuemax={25}
            aria-valuenow={secondsLeft}
          >
            <div
              className="h-full transition-[width] duration-75 ease-linear"
              style={{
                width: `${phase === "playing" ? progressPct : 0}%`,
                backgroundColor: isUrgent ? "#FF4757" : "#FF2E93",
              }}
            />
          </div>
          <span
            className={`w-9 text-right font-pixel text-[9px] tabular-nums ${
              isUrgent ? "text-[#FF4757]" : "text-[#F8F5FF]"
            }`}
          >
            {phase === "playing"
              ? `${String(secondsLeft).padStart(2, "0")}s`
              : "--"}
          </span>
        </div>

        {/* CENTER 16-BIT PIXEL BRIDGE CARD */}
        <div className="pixel-card px-2.5 py-2.5 sm:px-5 sm:py-3.5">
          <SignalBridge
            leftWord={currentPair.left}
            rightWord={currentPair.right}
            state={bridgeState}
            bridgeWord={submittedWord}
            tier={currentReveal?.tier ?? "DEEP_CUT"}
            points={currentReveal?.score}
            compact
          />
        </div>

        {/* INPUT BAR OR INSTANT REVEAL PANEL */}
        {phase === "playing" || phase === "evaluating" ? (
          <form onSubmit={handleFormSubmit} className="flex flex-col gap-1.5">
            <div
              key={shakeKey}
              className={`flex items-stretch gap-2 ${
                validationError ? "animate-bridge-shake" : ""
              }`}
            >
              <input
                ref={inputRef}
                type="text"
                inputMode="text"
                maxLength={36}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                disabled={phase === "evaluating"}
                value={inputValue}
                onChange={(e) => {
                  const next = e.target.value;
                  if (next.length > inputValue.length) {
                    soundEngine.playKeyClick();
                  }
                  setInputValue(next);
                  if (validationError) setValidationError(null);
                }}
                placeholder="1–3 words..."
                aria-label="Enter 1 to 3 word bridge connection"
                className={`min-w-0 flex-1 border bg-[#130722] px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.04em] text-[#F8F5FF] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#9B87BC] focus:outline-none disabled:opacity-60 ${
                  validationError
                    ? "border-[#FF4757] focus:border-[#FF4757]"
                    : "border-[#3D1A69] focus:border-[#FF2E93]"
                }`}
              />
              <button
                type="submit"
                disabled={phase === "evaluating"}
                className="btn-brass shrink-0 px-3.5 font-pixel text-[9px] uppercase disabled:cursor-not-allowed disabled:opacity-60"
              >
                {phase === "evaluating" ? "SCAN" : "CONNECT >>"}
              </button>
            </div>

            <div className="flex items-center justify-between px-0.5 font-mono text-[10px]">
              {validationError ? (
                <span role="alert" className="font-bold text-[#FF4757]">
                  ⚠ {validationError}
                </span>
              ) : (
                <span
                  className={
                    wordCount > 4
                      ? "font-bold text-[#FF4757]"
                      : wordCount === 4
                        ? "text-[#FF2E93]"
                        : "text-[#C4B5DC]"
                  }
                >
                  {wordCount}/3 WORDS MAX • {currentTheme.themeName}
                </span>
              )}
              <span className="hidden text-[#9B87BC] sm:inline">
                ENTER TO SEND
              </span>
            </div>

            {roundIndex === 0 && !validationError && (
              <p className="px-0.5 font-mono text-[10px] text-[#C4B5DC]">
                Obvious link = 15 pts • Deep leap = 90–100 pts
              </p>
            )}
          </form>
        ) : (
          currentReveal &&
          revealTierCfg && (
            <div className="pixel-card flex flex-col gap-2.5 p-3.5 sm:p-4">
              {/* Vivid Score Tier Badge (ONLY vivid on reveal) */}
              <div className="flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-1.5 border px-2.5 py-1 font-pixel text-[9px] uppercase"
                  style={{
                    color: revealTierCfg.badgeTextColor,
                    backgroundColor: revealTierCfg.bgTint,
                    borderColor: revealTierCfg.badgeBorderColor,
                  }}
                >
                  <span>{getTierIcon(currentReveal.tier)}</span>
                  <span>
                    {currentReveal.score} PTS — {revealTierCfg.label}
                  </span>
                </div>

                {currentReveal.score > 0 && (
                  <span className="font-pixel text-[8px] text-[#C4B5DC] uppercase">
                    TOP {Math.max(1, 100 - currentReveal.clevernessPercentile)}%
                  </span>
                )}
              </div>

              {/* 1-Line AI Verdict */}
              <p className="font-mono text-xs leading-snug font-bold text-[#F8F5FF] sm:text-sm">
                {currentReveal.verdict}
              </p>

              {/* SPAN-BY-SPAN GHOST REVEAL (1v1 Ghost-Race Mode when host played) */}
              {isGhostDuel &&
                ghostDuel &&
                currentHostSpan &&
                currentHostSpan.hostTier && (
                  <div className="space-y-2 border border-[#3D1A69] bg-[#130722] p-2.5">
                    <div className="flex items-center justify-between gap-2 font-pixel text-[8px] uppercase">
                      <span className="text-[#C4B5DC]">⚔️ GHOST COMPARISON</span>
                      <span
                        className="border px-1.5 py-0.5"
                        style={{
                          borderColor:
                            ghostLeadDiff > 0
                              ? "#00F59B"
                              : ghostLeadDiff < 0
                                ? "#FF4757"
                                : "#FF2E93",
                          color:
                            ghostLeadDiff > 0
                              ? "#00F59B"
                              : ghostLeadDiff < 0
                                ? "#FF4757"
                                : "#FF2E93",
                        }}
                      >
                        {ghostLeadDiff > 0
                          ? `YOU LEAD +${ghostLeadDiff}`
                          : ghostLeadDiff < 0
                            ? `${ghostDuel.hostName} LEADS +${Math.abs(ghostLeadDiff)}`
                            : "DEAD EVEN"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                      <div
                        className="border bg-[#2B124C] p-2"
                        style={{ borderColor: revealTierCfg.color }}
                      >
                        <p className="text-[9px] text-[#C4B5DC]">YOU</p>
                        <p
                          className="truncate font-bold uppercase"
                          style={{ color: revealTierCfg.color }}
                        >
                          {currentReveal.answer || "TIME OUT"} •{" "}
                          {currentReveal.score}
                        </p>
                      </div>
                      <div
                        className="border bg-[#2B124C] p-2"
                        style={{
                          borderColor:
                            SIGNAL_TIERS[currentHostSpan.hostTier].color,
                        }}
                      >
                        <p className="truncate text-[9px] text-[#C4B5DC]">
                          {ghostDuel.hostName}
                        </p>
                        <p
                          className="truncate font-bold uppercase"
                          style={{
                            color: SIGNAL_TIERS[currentHostSpan.hostTier].color,
                          }}
                        >
                          {currentHostSpan.hostAnswer || "TIME OUT"} •{" "}
                          {currentHostSpan.hostScore ?? 0}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

              {/* Frosted 100-Pt Genius Link Pill (only shown when score < 100) */}
              {currentReveal.score < 100 && currentReveal.idealGeniusBridge && (
                hasPass ? (
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border border-[#3D1A69] bg-[#130722] px-3 py-2 font-mono text-[11px]">
                    <span className="shrink-0 text-[#C4B5DC] uppercase">
                      💡 100-PT GENIUS LINK:
                    </span>
                    <span className="break-normal text-right font-bold text-[#00F59B] uppercase">
                      {currentReveal.idealGeniusBridge}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenPaywall?.()}
                    className="flex w-full items-center justify-between gap-2 border border-[#3D1A69] bg-[#130722] px-3 py-2 text-left font-mono text-[11px] transition-colors hover:border-[#6A32AD]"
                  >
                    <span className="shrink-0 text-[#C4B5DC] uppercase">
                      💡 100-PT GENIUS LINK:
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className="bg-[#36175E] px-2 py-0.5 text-[#F8F5FF] blur-[4px] select-none"
                        aria-hidden="true"
                      >
                        ██████████
                      </span>
                      <span className="text-[#C4B5DC]">🔒</span>
                    </span>
                  </button>
                )
              )}

              {/* ONE Dominant Matte Brass Next Round CTA */}
              <button
                ref={advanceBtnRef}
                type="button"
                onClick={handleAdvance}
                className="btn-brass flex w-full items-center justify-between px-4 py-2.5 font-pixel text-[9px] uppercase sm:text-[10px] lg:py-3"
              >
                <span>{advanceLabel}</span>
                <span className="hidden text-[8px] opacity-65 sm:inline">
                  [ENTER]
                </span>
              </button>
            </div>
          )
        )}
      </div>
    </section>
  );
}
