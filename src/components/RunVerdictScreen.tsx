"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BRIDGE_PACKS, type BridgePack, type PackId } from "@/data/pairs";
import { calculateTopPercent, getRankTitle } from "@/data/percentiles";
import { SIGNAL_TIERS } from "@/lib/signals";
import { generateAndShareCard } from "@/lib/shareCard";
import { telemetry } from "@/lib/telemetry";
import type { RoundResult } from "@/components/ActivePlayStage";
import type { PaywallTrigger } from "@/components/PaywallModal";

interface RunVerdictScreenProps {
  pack: BridgePack;
  results: RoundResult[];
  streak: number;
  hasPass: boolean;
  onOpenPaywall: (trigger: PaywallTrigger, deckName?: string) => void;
  onRedeemSpan: (roundIndex: number) => void;
  onStartEndless: () => void;
  onStartDeck: (packId: PackId) => void;
  onOpenCustomDuel: () => void;
  onPlayAgain: () => void;
  onResetDemo: () => void;
}

function getTimeUntilMidnight(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const s = String(diffSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function RunVerdictScreen({
  pack,
  results,
  streak,
  hasPass,
  onOpenPaywall,
  onRedeemSpan,
  onStartEndless,
  onStartDeck,
  onOpenCustomDuel,
  onPlayAgain,
  onResetDemo,
}: RunVerdictScreenProps) {
  const totalScore = useMemo(
    () => results.reduce((sum, r) => sum + r.score, 0),
    [results]
  );
  const maxPossible = results.length * 100;
  const normalizedScore500 =
    maxPossible > 0 ? Math.round((totalScore / maxPossible) * 500) : 0;

  const { topPercent } = useMemo(
    () => calculateTopPercent(normalizedScore500),
    [normalizedScore500]
  );
  const rank = useMemo(
    () => getRankTitle(normalizedScore500),
    [normalizedScore500]
  );

  // Animated rolling score count-up
  const [displayScore, setDisplayScore] = useState(0);
  useEffect(() => {
    let rafId: number;
    const duration = 700;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(totalScore * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [totalScore]);

  // Live midnight countdown timer
  const [countdown, setCountdown] = useState<string>("--:--:--");
  useEffect(() => {
    const init = window.setTimeout(() => {
      setCountdown(getTimeUntilMidnight());
    }, 0);
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilMidnight());
    }, 1000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(id);
    };
  }, []);

  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [challengeToast, setChallengeToast] = useState(false);

  const handleShareCard = async () => {
    try {
      setShareStatus("RENDERING...");
      const outcome = await generateAndShareCard({
        results,
        totalScore,
        topPercent,
        rankTitle: rank.title,
        rankColor: rank.color,
        packName: pack.name,
        packCode: pack.code,
        streak,
      });
      telemetry.track("share_card_exported", {
        totalScore,
        topPercent,
        packId: pack.id,
        outcome,
      });
      setShareStatus(outcome === "shared" ? "SHARED ✓" : "PNG SAVED ✓");
      window.setTimeout(() => setShareStatus(null), 2600);
    } catch {
      setShareStatus("EXPORT FAILED");
      window.setTimeout(() => setShareStatus(null), 2200);
    }
  };

  const handleChallengeFriend = async () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://bridge.play";
    const params = new URLSearchParams({
      challenge: "Player",
      score: String(totalScore),
      pack: pack.id,
    });
    const url = `${origin}/?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore clipboard restrictions
    }
    telemetry.track("challenge_link_copied", {
      type: "run_challenge",
      score: totalScore,
      packId: pack.id,
    });
    setChallengeToast(true);
    window.setTimeout(() => setChallengeToast(false), 2600);
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-4 pb-10">
      {/* 1. HERO SUMMARY CARD */}
      <section
        aria-label="Run Verdict Summary"
        className="hardware-card rounded-sm p-4 sm:p-5"
      >
        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-[#8892A8] uppercase">
          <span>
            {pack.code} {"//"} {pack.name} VERDICT
          </span>
          <span className="rounded-sm border border-[#FFB800]/40 bg-[#FFB800]/10 px-2 py-0.5 font-bold text-[#FFB800]">
            🔥 {Math.max(1, streak)}-DAY STREAK
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#8892A8] uppercase">
              TOTAL SIGNAL SCORE
            </p>
            <div className="mt-0.5 flex items-baseline gap-1.5 font-mono">
              <span className="text-5xl font-bold tracking-tight text-[#F4F6FA] tabular-nums">
                {displayScore}
              </span>
              <span className="text-lg text-[#8892A8]">/ {maxPossible}</span>
            </div>
          </div>

          <div className="text-right">
            <p
              className="font-sans text-base font-bold tracking-[0.04em] uppercase sm:text-lg"
              style={{ color: rank.color }}
            >
              {rank.title}
            </p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#00F59B]">
              Top {topPercent}% of today&apos;s minds
            </p>
          </div>
        </div>

        {/* Spoiler-Free Signal Color Blocks Strip */}
        <div className="mt-4 flex items-center gap-1.5">
          {results.map((r, i) => {
            const cfg = SIGNAL_TIERS[r.tier];
            return (
              <div
                key={`${r.pair.id}-${i}`}
                className="flex flex-1 flex-col items-center rounded-[2px] border py-1.5 font-mono text-[10px] font-bold"
                style={{
                  borderColor: cfg.borderTint,
                  backgroundColor: cfg.bgTint,
                  color: cfg.color,
                }}
              >
                <span>{r.score}</span>
              </div>
            );
          })}
        </div>

        {/* PRIMARY VIRAL ACTIONS */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleShareCard}
            className="flex items-center justify-center gap-2 rounded-sm bg-[#00F59B] px-3 py-3 font-mono text-xs font-bold tracking-[0.14em] text-[#0B0D12] uppercase shadow-[0_0_24px_-8px_rgba(0,245,155,0.65)] transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <span>{shareStatus ?? "[ SHARE RESULT CARD ]"}</span>
          </button>

          <button
            type="button"
            onClick={handleChallengeFriend}
            className="flex items-center justify-center gap-2 rounded-sm border border-[#343D54] bg-[#1A202E] px-3 py-3 font-mono text-xs font-bold tracking-[0.14em] text-[#F4F6FA] uppercase transition-colors hover:border-[#FFB800] hover:text-[#FFB800] active:scale-[0.99]"
          >
            <span>
              {challengeToast
                ? "CHALLENGE LINK COPIED ✓"
                : "[ CHALLENGE A FRIEND ]"}
            </span>
          </button>
        </div>
      </section>

      {/* 2. 5-SPAN VISUAL STRIP + HOOK A (GENIUS ANSWERS) + HOOK B (REDEEM) */}
      <section aria-label="Span Breakdown" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5 font-mono text-[10px] tracking-[0.16em] text-[#8892A8] uppercase">
          <span>{results.length}-SPAN TELEMETRY BREAKDOWN</span>
          <span>{hasPass ? "PASS ACTIVE ✦" : "TAP LOCKED TO UNLOCK"}</span>
        </div>

        {results.map((r, idx) => {
          const cfg = SIGNAL_TIERS[r.tier];
          const isRedeemable = r.score === 0 || r.score === 15;
          const showGeniusHook = r.score < 100 && Boolean(r.pair.sampleGeniusAnswer);

          return (
            <div
              key={`${r.pair.id}-${idx}`}
              className="hardware-card rounded-sm p-3 sm:p-3.5"
            >
              {/* Top Row: Pair + Submitted Bridge + Score */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: cfg.color,
                        boxShadow: `0 0 8px ${cfg.glow}`,
                      }}
                    />
                    <span className="font-bold text-[#F4F6FA]">
                      {r.pair.left}
                    </span>
                    <span className="text-[#8892A8]">──[</span>
                    <span className="font-bold" style={{ color: cfg.color }}>
                      {r.answer || "TIME OUT"}
                    </span>
                    <span className="text-[#8892A8]">]──</span>
                    <span className="font-bold text-[#F4F6FA]">
                      {r.pair.right}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-snug text-[#8892A8]">
                    {r.verdict}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5 font-mono">
                  <span
                    className="rounded-sm border px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      color: cfg.color,
                      borderColor: cfg.borderTint,
                      backgroundColor: cfg.bgTint,
                    }}
                  >
                    {r.score} PTS
                  </span>

                  {/* HOOK B: EGO / REDEMPTION — RETRY BROKEN OR SURFACE SPANS */}
                  {isRedeemable && (
                    <button
                      type="button"
                      onClick={() => {
                        if (hasPass) {
                          onRedeemSpan(idx);
                        } else {
                          onOpenPaywall("redeem");
                        }
                      }}
                      className="rounded-sm border border-[#FF4757]/50 bg-[#FF4757]/12 px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] text-[#FF4757] uppercase transition-colors hover:bg-[#FF4757]/20"
                    >
                      🔄 REDEEM SPAN
                    </button>
                  )}
                </div>
              </div>

              {/* HOOK A: CURIOSITY GAP — BLURRED 100-PT GENIUS ANSWER */}
              {showGeniusHook && (
                <div className="mt-2.5 border-t border-[#252B3B]/80 pt-2">
                  {hasPass ? (
                    <div className="rounded-sm border border-[#00F59B]/35 bg-[#00F59B]/8 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="text-[#8892A8]">
                          💡 100-PT GENIUS SPAN:
                        </span>
                        <span className="font-bold tracking-[0.06em] text-[#00F59B] uppercase">
                          {r.pair.sampleGeniusAnswer}
                        </span>
                      </div>
                      {r.pair.sampleGeniusWhy && (
                        <p className="mt-0.5 text-[11px] text-[#F4F6FA]/90">
                          {r.pair.sampleGeniusWhy}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenPaywall("genius_answers")}
                      className="group flex w-full items-center justify-between gap-2 rounded-sm border border-[#252B3B] bg-[#0B0D12]/90 px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors hover:border-[#00F59B]/60"
                    >
                      <span className="text-[#8892A8] group-hover:text-[#F4F6FA]">
                        💡 100-PT GENIUS SPAN:
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span
                          className="rounded-sm bg-[#1A202E] px-2 py-0.5 text-[#F4F6FA] blur-[4px] select-none"
                          aria-hidden="true"
                        >
                          ██████████
                        </span>
                        <span className="text-[10px] text-[#00F59B]">🔒</span>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* 3. HOOK C & D: ENDLESS IMPULSE, 4 BRAIN DECKS & CUSTOM 1v1 DUEL */}
      <section
        aria-label="Pass Modes and Brain Decks"
        className="hardware-card space-y-3 rounded-sm p-4"
      >
        {/* 1-line Pass Perks Strip */}
        <p className="text-center font-mono text-[10px] tracking-[0.08em] text-[#8892A8]">
          ♾️ Endless Mode • 💡 All 100-Pt Answers • 🃏 4 Brain Decks • ⚔️ Custom
          1v1 Duels
        </p>

        {/* Endless Rush CTA */}
        <button
          type="button"
          onClick={() => {
            if (hasPass) {
              onStartEndless();
            } else {
              onOpenPaywall("endless");
            }
          }}
          className="flex w-full items-center justify-between rounded-sm border border-[#A855F7]/60 bg-[#A855F7]/15 px-4 py-3 font-mono text-xs font-bold tracking-[0.14em] text-[#F4F6FA] uppercase transition-all hover:bg-[#A855F7]/25"
        >
          <span>♾️ PLAY ENDLESS RUSH</span>
          <span className="text-[10px] text-[#A855F7]">
            {hasPass ? "SURVIVAL →" : "🔒 PASS"}
          </span>
        </button>

        {/* 2x2 Visual Brain Decks Grid */}
        <div className="grid grid-cols-2 gap-2">
          {BRIDGE_PACKS.filter((p) => p.locked).map((deck) => (
            <button
              key={deck.id}
              type="button"
              onClick={() => {
                if (hasPass) {
                  onStartDeck(deck.id);
                } else {
                  onOpenPaywall("deck", deck.name);
                }
              }}
              className="group flex flex-col justify-between rounded-sm border border-[#252B3B] bg-[#0B0D12]/80 p-3 text-left transition-colors hover:border-[#343D54] hover:bg-[#141822]"
            >
              <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.14em] text-[#8892A8]">
                <span>{deck.code}</span>
                <span style={{ color: deck.accentColor }}>
                  {hasPass ? "PLAY →" : "🔒"}
                </span>
              </div>
              <div className="mt-1.5 font-sans text-xs font-bold tracking-[0.04em] text-[#F4F6FA] uppercase">
                {deck.name}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8892A8]">
                5 SPANS • 500 PTS
              </div>
            </button>
          ))}
        </div>

        {/* HOOK D: CUSTOM 1v1 DUEL BUILDER */}
        <button
          type="button"
          onClick={() => {
            if (hasPass) {
              onOpenCustomDuel();
            } else {
              onOpenPaywall("custom_duel");
            }
          }}
          className="flex w-full items-center justify-between rounded-sm border border-[#38BDF8]/50 bg-[#38BDF8]/10 px-4 py-2.5 font-mono text-xs font-bold tracking-[0.13em] text-[#38BDF8] uppercase transition-colors hover:bg-[#38BDF8]/20"
        >
          <span>⚔️ CREATE CUSTOM 1v1 DUEL</span>
          <span className="text-[10px]">{hasPass ? "BUILD →" : "🔒 PASS"}</span>
        </button>
      </section>

      {/* 4. TOMORROW'S MIDNIGHT COUNTDOWN + FOOTER */}
      <footer className="flex flex-col items-center gap-2 border-t border-[#252B3B]/80 pt-4 font-mono">
        <div className="flex items-center gap-2 text-xs text-[#8892A8]">
          <span>NEXT DAILY RUN IN</span>
          <span className="rounded-sm border border-[#252B3B] bg-[#141822] px-2 py-0.5 font-bold text-[#F4F6FA] tabular-nums">
            {countdown}
          </span>
        </div>
        <div className="flex items-center gap-4 text-[10px] tracking-[0.14em] text-[#8892A8] uppercase">
          <button
            type="button"
            onClick={onPlayAgain}
            className="hover:text-[#F4F6FA]"
          >
            [ REPLAY DAILY ]
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="hover:text-[#FF4757]"
          >
            [ Reset Demo ]
          </button>
        </div>
      </footer>
    </main>
  );
}
