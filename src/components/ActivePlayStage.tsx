"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SignalBridge, type BridgeState } from "@/components/SignalBridge";
import { type BridgePack, type BridgePair } from "@/data/pairs";
import { SIGNAL_TIERS, type SignalTier } from "@/lib/signals";
import { soundEngine } from "@/lib/sound";
import { telemetry } from "@/lib/telemetry";
import type { ScoreResponseBody } from "@/app/api/score/route";

export interface RoundResult {
  pair: BridgePair;
  answer: string;
  isTimeout: boolean;
  score: 0 | 15 | 40 | 70 | 90 | 100;
  tier: SignalTier;
  verdict: string;
  clevernessPercentile: number;
  timeTakenMs: number;
  source: "gemini" | "fallback";
  latencyMs?: number;
}

export type PlayMode = "standard" | "endless" | "redeem" | "custom_duel";

interface ActivePlayStageProps {
  pack: BridgePack;
  pairs: BridgePair[];
  playMode?: PlayMode;
  hasPass?: boolean;
  onExit: () => void;
  onRunComplete?: (results: RoundResult[], totalScore: number) => void;
  onRedeemComplete?: (result: RoundResult) => void;
}

const ROUND_DURATION_MS = 25_000;
const URGENT_THRESHOLD_S = 6;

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
  hasPass = false,
  onExit,
  onRunComplete,
  onRedeemComplete,
}: ActivePlayStageProps) {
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

  const isEndless = playMode === "endless";
  const isRedeem = playMode === "redeem";
  const isCustomDuel = playMode === "custom_duel";

  const currentPair = pairs[roundIndex % pairs.length] ?? pairs[0];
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

  // Log run_started once on mount
  useEffect(() => {
    telemetry.track("run_started", {
      packId: pack.id,
      packCode: pack.code,
      playMode,
      pairCount: pairs.length,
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
        score: apiData.score,
        tier: apiData.tier,
        source: apiData.source,
        latencyMs: apiData.latencyMs,
        estCostUsd: apiData.source === "gemini" ? 0.0001 : 0.0,
      });

      // Ensure at least 360ms of electric packet sweep on fast fallback responses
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

  // Start / reset timer + Kahoot-style escalating beat on each playing round
  useEffect(() => {
    if (phase !== "playing") {
      soundEngine.stopRoundBeat();
      return;
    }

    submittingRef.current = false;
    roundStartRef.current = Date.now();
    msLeftRef.current = ROUND_DURATION_MS;

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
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
  }, [phase, roundIndex, submitAnswer]);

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
      if (currentReveal.tier === "BROKEN" || roundIndex + 1 >= pairs.length) {
        onRunComplete?.(results, totalScore);
        return;
      }
      setRoundIndex((i) => i + 1);
      setInputValue("");
      setValidationError(null);
      setSubmittedWord(undefined);
      setCurrentReveal(null);
      setMsLeft(ROUND_DURATION_MS);
      setPhase("playing");
      return;
    }

    // Standard 5-span run
    if (roundIndex + 1 >= pairs.length) {
      onRunComplete?.(results, totalScore);
      return;
    }

    setRoundIndex((i) => i + 1);
    setInputValue("");
    setValidationError(null);
    setSubmittedWord(undefined);
    setCurrentReveal(null);
    setMsLeft(ROUND_DURATION_MS);
    setPhase("playing");
  }, [
    phase,
    currentReveal,
    isRedeem,
    isCustomDuel,
    isEndless,
    roundIndex,
    pairs.length,
    results,
    totalScore,
    onRedeemComplete,
    onRunComplete,
  ]);

  // Desktop speedflow: press Enter during reveal state to advance immediately
  useEffect(() => {
    if (phase !== "reveal") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      if (Date.now() - revealTimestampRef.current < 260) return;
      e.preventDefault();
      e.stopPropagation();
      window.setTimeout(() => handleAdvance(), 0);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [phase, handleAdvance]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== "playing") return;

    const trimmed = inputValue.trim();
    if (!trimmed) {
      // Ignore stray Enter keystrokes within 250ms of round mount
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

  const advanceLabel = isRedeem
    ? "APPLY REDEEMED SPAN →"
    : isCustomDuel
      ? "VIEW DUEL VERDICT →"
      : isEndless
        ? endlessBroken || roundIndex + 1 >= pairs.length
          ? "END RUSH & VIEW SCORE →"
          : `SURVIVED! NEXT SPAN (#${roundIndex + 2}) →`
        : roundIndex + 1 >= pairs.length
          ? "VIEW RUN VERDICT →"
          : "NEXT SPAN →";

  return (
    <section
      aria-label="Active Span Stage"
      className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-start px-4 pt-3 pb-6"
    >
      <div className="flex flex-col gap-2.5">
        {/* TOP BAR */}
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] tracking-[0.12em]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.stopRoundBeat();
                onExit();
              }}
              className="rounded-sm border border-[#252B3B] bg-[#141822] px-2 py-1 text-[10px] text-[#8892A8] transition-colors hover:border-[#343D54] hover:text-[#F4F6FA]"
              aria-label="Exit run"
            >
              ✕
            </button>
            <span className="font-bold text-[#F4F6FA] uppercase">
              {isEndless
                ? `♾️ RUSH #${roundIndex + 1}`
                : isRedeem
                  ? "🔄 REDEEM SPAN"
                  : isCustomDuel
                    ? "⚔️ 1v1 DUEL"
                    : `SPAN ${roundIndex + 1} OF ${pairs.length}`}
            </span>
          </div>

          {/* 5 Color-Coded Progress Pills (Standard) OR Survival Streak (Endless) */}
          {isEndless ? (
            <span className="rounded-sm border border-[#00F59B]/40 bg-[#00F59B]/10 px-2 py-0.5 text-[10px] font-bold text-[#00F59B]">
              STREAK: {endlessStreak}
            </span>
          ) : !isRedeem && !isCustomDuel ? (
            <div
              className="flex items-center gap-1.5"
              aria-label="Span progress indicators"
            >
              {pairs.map((p, idx) => {
                const completed = results[idx];
                const isCurrent = idx === roundIndex && !completed;
                const pillColor = completed
                  ? SIGNAL_TIERS[completed.tier].color
                  : isCurrent
                    ? "#F4F6FA"
                    : "#252B3B";
                return (
                  <span
                    key={p.id}
                    className="h-2 w-5 rounded-[1px] transition-all duration-300 sm:w-6"
                    style={{
                      backgroundColor: pillColor,
                      boxShadow: completed
                        ? `0 0 8px ${SIGNAL_TIERS[completed.tier].glow}`
                        : "none",
                    }}
                  />
                );
              })}
            </div>
          ) : null}

          {/* Running Total Score */}
          <div className="tabular-nums text-[#8892A8]">
            <strong className="text-[#F4F6FA]">{totalScore}</strong>
            {!isEndless && !isRedeem && !isCustomDuel ? " / 500" : " PTS"}
          </div>
        </div>

        {/* DRAINING 25-SECOND SIGNAL PROGRESS BAR */}
        <div className="flex items-center gap-2.5">
          <div
            className={`relative h-2 flex-1 overflow-hidden rounded-[1px] border bg-[#141822] transition-colors ${
              isUrgent
                ? "animate-pulse border-[#FF4757]/80 shadow-[0_0_14px_rgba(255,71,87,0.55)]"
                : "border-[#252B3B]"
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
                backgroundColor: isUrgent
                  ? "#FF4757"
                  : secondsLeft <= 12
                    ? "#FFB800"
                    : "#00F59B",
                boxShadow: isUrgent
                  ? "0 0 12px rgba(255,71,87,0.8)"
                  : "none",
              }}
            />
          </div>
          <span
            className={`w-10 text-right font-mono text-xs font-bold tabular-nums ${
              isUrgent
                ? "animate-pulse text-[#FF4757]"
                : secondsLeft <= 12 && phase === "playing"
                  ? "text-[#FFB800]"
                  : "text-[#F4F6FA]"
            }`}
          >
            {phase === "playing"
              ? `${String(secondsLeft).padStart(2, "0")}s`
              : "--"}
          </span>
        </div>

        {/* CENTER HARDWARE BRIDGE CARD */}
        <div className="hardware-card rounded-sm px-3 py-3 sm:px-5 sm:py-4">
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
                placeholder="1–3 word bridge..."
                aria-label="Enter 1 to 3 word bridge connection"
                className={`min-w-0 flex-1 rounded-sm border bg-[#141822] px-3.5 py-2.5 font-mono text-base font-semibold tracking-[0.04em] text-[#F4F6FA] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#8892A8]/70 focus:outline-none disabled:opacity-60 ${
                  validationError
                    ? "border-[#FF4757] focus:border-[#FF4757]"
                    : "border-[#252B3B] focus:border-[#00F59B]"
                }`}
              />
              <button
                type="submit"
                disabled={phase === "evaluating"}
                className="shrink-0 rounded-sm border border-[#00F59B] bg-[#00F59B] px-3.5 font-mono text-xs font-bold tracking-[0.14em] text-[#0B0D12] uppercase transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:border-[#252B3B] disabled:bg-[#252B3B] disabled:text-[#8892A8]"
              >
                {phase === "evaluating" ? "SCAN..." : "LOCK IN"}
              </button>
            </div>

            <div className="flex items-center justify-between px-0.5 font-mono text-[10px] tracking-[0.1em]">
              {validationError ? (
                <span role="alert" className="font-semibold text-[#FF4757]">
                  ⚠ {validationError}
                </span>
              ) : (
                <span
                  className={
                    wordCount > 4
                      ? "font-semibold text-[#FF4757]"
                      : wordCount === 4
                        ? "text-[#FFB800]"
                        : "text-[#8892A8]"
                  }
                >
                  {wordCount}/3 WORDS MAX
                </span>
              )}
              <span className="hidden text-[#8892A8] sm:inline">
                ENTER TO LOCK IN
              </span>
            </div>
          </form>
        ) : (
          currentReveal &&
          revealTierCfg && (
            <div className="hardware-card flex flex-col gap-2.5 rounded-sm p-3.5 sm:p-4">
              {/* Tier Badge + Cleverness Percentile */}
              <div className="flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-xs font-bold tracking-[0.12em] uppercase"
                  style={{
                    color: revealTierCfg.color,
                    backgroundColor: revealTierCfg.bgTint,
                    borderColor: revealTierCfg.borderTint,
                    boxShadow: `0 0 18px -6px ${revealTierCfg.glow}`,
                  }}
                >
                  <span>{getTierIcon(currentReveal.tier)}</span>
                  <span>
                    {currentReveal.score} PTS — {revealTierCfg.label}
                  </span>
                </div>

                {currentReveal.score > 0 && (
                  <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#8892A8] uppercase">
                    TOP {Math.max(1, 100 - currentReveal.clevernessPercentile)}%
                  </span>
                )}
              </div>

              {/* 1-Line AI Verdict */}
              <p className="text-sm leading-snug font-medium text-[#F4F6FA]">
                {currentReveal.verdict}
              </p>

              {/* Frosted 100-Pt Genius Answer Teaser Pill */}
              {currentPair.sampleGeniusAnswer && (
                <div className="flex items-center justify-between gap-2 rounded-sm border border-[#252B3B] bg-[#0B0D12]/90 px-3 py-2 font-mono text-[11px]">
                  <span className="shrink-0 tracking-[0.1em] text-[#8892A8] uppercase">
                    {hasPass ? "✦" : "🔒"} 100-PT GENIUS ANSWER:
                  </span>
                  {hasPass ? (
                    <span className="truncate font-bold tracking-[0.08em] text-[#00F59B] uppercase">
                      {currentPair.sampleGeniusAnswer}
                    </span>
                  ) : (
                    <span
                      aria-label="Locked 100 point genius answer"
                      className="relative inline-flex items-center rounded-sm border border-[#252B3B] bg-[#141822] px-2 py-0.5 text-[#F4F6FA]"
                    >
                      <span className="blur-[4px] select-none" aria-hidden="true">
                        ██████████
                      </span>
                    </span>
                  )}
                </div>
              )}

              {/* Next Span CTA */}
              <button
                type="button"
                onClick={handleAdvance}
                className="flex w-full items-center justify-between rounded-sm bg-[#F4F6FA] px-4 py-2.5 font-mono text-xs font-bold tracking-[0.16em] text-[#0B0D12] uppercase transition-all hover:bg-[#00F59B] active:scale-[0.99]"
              >
                <span className="opacity-60">[</span>
                <span>{advanceLabel}</span>
                <span className="hidden text-[10px] opacity-60 sm:inline">
                  ENTER ]
                </span>
                <span className="opacity-60 sm:hidden">]</span>
              </button>
            </div>
          )
        )}
      </div>
    </section>
  );
}
