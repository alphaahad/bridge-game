"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BRIDGE_PACKS, type BridgePack } from "@/data/pairs";
import {
  calculateTopPercent,
  formatPercentileRank,
  getRankTitle,
} from "@/data/percentiles";
import { SIGNAL_TIERS } from "@/lib/signals";
import { ARCADE_THEMES, type ThemeCategoryId } from "@/lib/themes";
import { generateAndShareCard } from "@/lib/shareCard";
import { telemetry } from "@/lib/telemetry";
import type { RoundResult } from "@/components/ActivePlayStage";
import type { PendingPaywallAction } from "@/components/PaywallModal";

interface RunVerdictScreenProps {
  pack: BridgePack;
  results: RoundResult[];
  streak: number;
  hasPass: boolean;
  onOpenPaywall: (action: PendingPaywallAction) => void;
  onOpenHostDuel: () => void;
  onRedeemSpan: (roundIndex: number) => void;
  onStartEndless: () => void;
  onStartDeck: (packId: ThemeCategoryId) => void;
  onOpenCustomDuel: () => void;
  onPlayAgain: () => void;
  onResetDemo: () => void;
}

function getTimeUntilMidnight(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(
    0,
    Math.floor((midnight.getTime() - now.getTime()) / 1000)
  );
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
  onOpenHostDuel,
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
        themeId: pack.id,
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

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-3 pt-4 pb-10 sm:px-4">
      {/* 1. HERO SUMMARY CARD (ABOVE THE FOLD) */}
      <section
        aria-label="Run Verdict Summary"
        className="pixel-card p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2 font-pixel text-[8px] text-[#C4B5DC] uppercase">
          <span className="truncate">
            {pack.code} • {pack.name}
          </span>
          <span className="shrink-0 border border-[#4D2480] bg-[#130722] px-2 py-0.5 text-[#F8F5FF]">
            🔥 {Math.max(1, streak)}D STREAK
          </span>
        </div>

        <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.12em] text-[#C4B5DC] uppercase">
              TOTAL SCORE
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-pixel text-3xl text-[#F8F5FF] tabular-nums sm:text-4xl">
                {displayScore}
              </span>
              <span className="font-mono text-sm text-[#C4B5DC]">
                /{maxPossible}
              </span>
            </div>
          </div>

          <div className="text-right">
            <p
              className="font-pixel text-[10px] uppercase sm:text-xs"
              style={{ color: rank.color }}
            >
              {rank.title}
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-[#C4B5DC]">
              {formatPercentileRank(topPercent)}
            </p>
          </div>
        </div>

        {/* Spoiler-Free Signal Color Blocks Strip (Vivid Reveal Signals) */}
        <div className="mt-4 flex items-center gap-1.5">
          {results.map((r, i) => {
            const cfg = SIGNAL_TIERS[r.tier];
            return (
              <div
                key={`${r.pair.id}-${i}`}
                className="flex flex-1 flex-col items-center border py-1.5 font-pixel text-[9px]"
                style={{
                  borderColor: cfg.badgeBorderColor,
                  backgroundColor: cfg.bgTint,
                  color: cfg.badgeTextColor,
                }}
              >
                <span>{r.score}</span>
              </div>
            );
          })}
        </div>

        {/* ABOVE-THE-FOLD CTAS: ONE Dominant Matte Brass CTA + Quiet Stone Secondary */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              if (hasPass) {
                onStartEndless();
              } else {
                onOpenPaywall({ trigger: "endless" });
              }
            }}
            className="btn-brass flex flex-col items-center justify-center px-3 py-2.5 uppercase"
          >
            <span className="font-pixel text-[8px] leading-relaxed">
              ∞ PLAY ENDLESS • 126K+ {hasPass ? "" : "🔒"}
            </span>
            <span className="mt-0.5 font-mono text-[9px] font-bold opacity-80">
              SUDDEN DEATH • 1 BROKEN ENDS RUN
            </span>
          </button>

          <button
            type="button"
            onClick={handleShareCard}
            className="btn-stone flex items-center justify-center px-3 py-3 font-pixel text-[8px] uppercase sm:text-[9px]"
          >
            <span>{shareStatus ?? "SHARE RESULT CARD"}</span>
          </button>
        </div>

        {/* Host-Pays, Guest-Plays-Free 1v1 Challenge CTA (Quiet Stone) */}
        <button
          type="button"
          onClick={() => {
            if (hasPass) {
              onOpenHostDuel();
            } else {
              onOpenPaywall({ trigger: "host_duel" });
            }
          }}
          className="btn-stone mt-2 flex w-full items-center justify-center px-3 py-2.5 font-pixel text-[8px] uppercase sm:text-[9px]"
        >
          <span>
            ⚔️ CHALLENGE A FRIEND (1v1) {hasPass ? ">>" : "🔒"}
          </span>
        </button>
      </section>

      {/* 2. ROUND BREAKDOWN + INLINE FREE-USER TEASERS */}
      <section aria-label="Round Breakdown" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5 font-pixel text-[8px] text-[#C4B5DC] uppercase">
          <span>{results.length}-ROUND BREAKDOWN</span>
          <span className={hasPass ? "text-[#FF2E93]" : "text-[#C4B5DC]"}>
            {hasPass ? "★ PRO ACTIVE" : "🔒 TAP TO UNLOCK"}
          </span>
        </div>

        {results.map((r, idx) => {
          const cfg = SIGNAL_TIERS[r.tier];
          const isRedeemable = r.score === 0 || r.score === 15;
          const geniusBridge =
            r.idealGeniusBridge || r.pair.sampleGeniusAnswer;
          const geniusWhy = r.idealGeniusWhy || r.pair.sampleGeniusWhy;
          const showGeniusHook = r.score < 100 && Boolean(geniusBridge);

          return (
            <div key={`${r.pair.id}-${idx}`} className="pixel-card p-3 sm:p-3.5">
              {/* Top Row: Pair + Submitted Bridge + Score */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                    <span
                      className="inline-block h-2 w-2 shrink-0"
                      style={{
                        backgroundColor: cfg.color,
                      }}
                    />
                    <span className="font-bold text-[#F8F5FF]">
                      {r.pair.left}
                    </span>
                    <span className="text-[#9B87BC]">──[</span>
                    <span className="font-bold" style={{ color: cfg.color }}>
                      {r.answer || "TIME OUT"}
                    </span>
                    <span className="text-[#9B87BC]">]──</span>
                    <span className="font-bold text-[#F8F5FF]">
                      {r.pair.right}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs leading-snug text-[#C4B5DC]">
                    {r.verdict}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span
                    className="border px-2 py-0.5 font-pixel text-[8px]"
                    style={{
                      color: cfg.badgeTextColor,
                      borderColor: cfg.badgeBorderColor,
                      backgroundColor: cfg.bgTint,
                    }}
                  >
                    {r.score} PTS
                  </span>

                  {/* INLINE TEASER B: RETRY ROUND (0 or 15 PTS) */}
                  {isRedeemable && (
                    <button
                      type="button"
                      onClick={() => {
                        if (hasPass) {
                          onRedeemSpan(idx);
                        } else {
                          onOpenPaywall({ trigger: "redeem", spanIndex: idx });
                        }
                      }}
                      className="btn-stone px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                    >
                      🔄 RETRY ROUND {hasPass ? "" : "🔒"}
                    </button>
                  )}
                </div>
              </div>

              {/* INLINE TEASER A: BLURRED 100-PT GENIUS LINK */}
              {showGeniusHook && (
                <div className="mt-2.5 border-t border-[#3D1A69] pt-2">
                  {hasPass ? (
                    <div className="border border-[#3D1A69] bg-[#130722] px-2.5 py-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-mono text-[11px]">
                        <span className="text-[#C4B5DC]">
                          💡 100-PT GENIUS LINK:
                        </span>
                        <span className="font-bold text-[#00F59B] uppercase">
                          {geniusBridge}
                        </span>
                      </div>
                      {geniusWhy && (
                        <p className="mt-0.5 font-mono text-[11px] text-[#F8F5FF]/90">
                          {geniusWhy}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenPaywall({ trigger: "genius_answers" })}
                      className="group flex w-full items-center justify-between gap-2 border border-[#3D1A69] bg-[#130722] px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors hover:border-[#6A32AD]"
                    >
                      <span className="text-[#C4B5DC] group-hover:text-[#F8F5FF]">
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
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* 3. 6 VISUAL 16-BIT CATEGORY CARTRIDGES + CUSTOM 1v1 DUEL */}
      <section
        aria-label="16-Bit Category Cartridges"
        className="pixel-card space-y-3 p-4"
      >
        <div className="flex items-center justify-between font-pixel text-[8px] uppercase">
          <span className="text-[#F8F5FF]">6 CATEGORY CARTRIDGES</span>
          <span className="text-[#C4B5DC]">126K+ PAIRS</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {BRIDGE_PACKS.map((cart) => {
            const theme = ARCADE_THEMES[cart.id];
            const isLocked = cart.locked && !hasPass;
            return (
              <button
                key={cart.id}
                type="button"
                onClick={() => {
                  if (isLocked) {
                    onOpenPaywall({
                      trigger: "deck",
                      deckId: cart.id,
                      deckName: cart.name,
                    });
                  } else {
                    onStartDeck(cart.id);
                  }
                }}
                className="group relative flex flex-col justify-between overflow-hidden border border-[#3D1A69] bg-[#130722] p-2.5 text-left transition-colors hover:border-[#6A32AD] hover:bg-[#36175E]"
              >
                {/* Cohesive 3px Cartridge Color Stripe */}
                <span
                  className="absolute top-0 right-0 left-0 h-[3px]"
                  style={{ backgroundColor: theme.accent }}
                />

                <div className="mt-1.5 flex w-full items-center justify-between gap-2 font-mono text-[10px] text-[#C4B5DC]">
                  <span className="shrink-0 font-bold">{cart.code}</span>
                  <span className="shrink-0 font-bold text-[#F8F5FF]">
                    {isLocked ? "🔒" : "PLAY >>"}
                  </span>
                </div>
                <div className="mt-1.5 font-pixel text-[8px] leading-relaxed text-[#F8F5FF] uppercase">
                  {cart.name}
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#9B87BC]">
                  {cart.comboLabel}
                </div>
              </button>
            );
          })}
        </div>

        {/* POST-GAME STACK: Quiet Stone Secondary Actions */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              if (hasPass) {
                onOpenHostDuel();
              } else {
                onOpenPaywall({ trigger: "host_duel" });
              }
            }}
            className="btn-stone flex w-full items-center justify-center px-3 py-2.5 font-pixel text-[8px] uppercase"
          >
            <span>⚔️ CHALLENGE A FRIEND (1v1) {hasPass ? "" : "🔒"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (hasPass) {
                onOpenCustomDuel();
              } else {
                onOpenPaywall({ trigger: "custom_duel" });
              }
            }}
            className="btn-stone flex w-full items-center justify-center px-3 py-2.5 font-pixel text-[8px] uppercase"
          >
            <span>✏️ CUSTOM PAIR DUEL {hasPass ? "" : "🔒"}</span>
          </button>
        </div>
      </section>

      {/* 4. TOMORROW'S MIDNIGHT COUNTDOWN + MOBILE RESET DEMO */}
      <footer className="flex flex-col items-center gap-2.5 border-t border-[#4D2480] pt-4 font-mono">
        <div className="flex items-center gap-2 text-xs text-[#C4B5DC]">
          <span>NEXT DAILY RUN IN</span>
          <span className="border border-[#4D2480] bg-[#130722] px-2 py-0.5 font-pixel text-[9px] text-[#F8F5FF] tabular-nums">
            {countdown}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#C4B5DC]">
          <button
            type="button"
            onClick={onPlayAgain}
            className="font-bold uppercase hover:text-[#F8F5FF]"
          >
            [ REPLAY DAILY ]
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="font-bold uppercase text-[#9B87BC] hover:text-[#FF4757]"
          >
            [ Switch to Free / Reset Demo ]
          </button>
        </div>
      </footer>
    </main>
  );
}
