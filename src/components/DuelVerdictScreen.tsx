"use client";

import React, { useMemo, useState } from "react";
import type { DuelPayload } from "@/lib/duel";
import type { RoundResult } from "@/components/ActivePlayStage";
import type { PendingPaywallAction } from "@/components/PaywallModal";
import { RoundFlashcardDeck } from "@/components/RoundFlashcardDeck";
import { ARCADE_THEMES } from "@/lib/themes";
import { calculateTopPercent } from "@/data/percentiles";
import { generateAndShareCard } from "@/lib/shareCard";
import { telemetry } from "@/lib/telemetry";

interface DuelVerdictScreenProps {
  duel: DuelPayload;
  guestResults: RoundResult[];
  streak: number;
  hasPass: boolean;
  onOpenPaywall: (action: PendingPaywallAction) => void;
  onStartRematch: () => void;
  onPlayDaily: () => void;
  onResetDemo: () => void;
}

export function DuelVerdictScreen({
  duel,
  guestResults,
  streak,
  hasPass,
  onOpenPaywall,
  onStartRematch,
  onPlayDaily,
  onResetDemo,
}: DuelVerdictScreenProps) {
  const guestTotal = useMemo(
    () => guestResults.reduce((s, r) => s + r.score, 0),
    [guestResults]
  );
  const hostTotal = useMemo(
    () => duel.spans.reduce((s, sp) => s + (sp.hostScore ?? 0), 0),
    [duel.spans]
  );
  const maxPossible = duel.spans.length * 100;
  const margin = guestTotal - hostTotal;
  const theme = ARCADE_THEMES[duel.category] ?? ARCADE_THEMES.daily;

  const outcomeBanner = !duel.hasHostScores
    ? { label: `⚔️ CHALLENGE COMPLETE`, color: "#3df0b0" }
    : margin > 0
      ? { label: `🏆 VICTORY +${margin}`, color: "#00F59B" }
      : margin < 0
        ? { label: `💀 DEFEATED ${margin}`, color: "#FF4757" }
        : { label: "🤝 DEAD TIE", color: "#FF2E93" };

  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const handleShareDuelCard = async () => {
    try {
      setShareStatus("RENDERING...");
      const { topPercent } = calculateTopPercent(guestTotal);
      const outcome = await generateAndShareCard({
        results: guestResults,
        totalScore: guestTotal,
        topPercent,
        rankTitle: `${outcomeBanner.label.replace(/^[^\w]+/, "")} VS ${duel.hostName}`,
        rankColor: outcomeBanner.color,
        packName: `1v1 DUEL VS ${duel.hostName}`,
        packCode: "1V1",
        themeId: duel.category,
        streak,
      });
      telemetry.track("share_card_exported", {
        type: "1v1_duel",
        guestTotal,
        hostTotal,
        margin,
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
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 overflow-x-hidden px-3 pt-4 pb-10 font-mono sm:px-4 lg:max-w-[680px] lg:pt-6 xl:max-w-[720px]">
      {/* 1. HERO 1v1 DUEL SCORECARD */}
      <section
        aria-label="1v1 Duel Scorecard"
        className="pixel-card p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2 font-pixel text-[8px] text-[#C4B5DC] uppercase">
          <span className="truncate">⚔️ 1v1 DUEL • {theme.label}</span>
          <span className="shrink-0 border border-[#4D2480] bg-[#130722] px-2 py-0.5 text-[#F8F5FF]">
            GUEST PASS
          </span>
        </div>

        {/* Winner Crown Banner */}
        <div
          className="mt-3.5 border bg-[#130722] px-3 py-3 text-center"
          style={{ borderColor: outcomeBanner.color }}
        >
          <p
            className="font-pixel text-sm uppercase sm:text-base"
            style={{ color: outcomeBanner.color }}
          >
            {outcomeBanner.label}
          </p>
          <p className="mt-1 font-mono text-xs text-[#C4B5DC]">
            {!duel.hasHostScores
              ? `You scored ${guestTotal}/${maxPossible} on ${duel.hostName}'s ${duel.spans.length}-pair challenge!`
              : margin > 0
                ? `You out-bridged ${duel.hostName} across ${duel.spans.length} rounds!`
                : margin < 0
                  ? `${duel.hostName}'s ghost took the crown this match.`
                  : `Deadlocked with ${duel.hostName} to the exact point.`}
          </p>
        </div>

        {/* Scoreboard: Side-by-Side if host played, single clean total if custom challenge */}
        {duel.hasHostScores ? (
          <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-center">
            <div className="border border-[#3D1A69] bg-[#130722] p-3">
              <p className="font-pixel text-[8px] text-[#C4B5DC]">YOU</p>
              <p className="mt-1 font-pixel text-2xl text-[#F8F5FF] tabular-nums">
                {guestTotal}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#C4B5DC]">
                / {maxPossible} PTS
              </p>
            </div>
            <div className="border border-[#3D1A69] bg-[#130722] p-3">
              <p className="truncate font-pixel text-[8px] text-[#C4B5DC]">
                {duel.hostName}
              </p>
              <p className="mt-1 font-pixel text-2xl text-[#F8F5FF] tabular-nums">
                {hostTotal}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#C4B5DC]">
                / {maxPossible} PTS
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-3.5 border border-[#3D1A69] bg-[#130722] p-3 text-center">
            <p className="font-pixel text-[8px] text-[#C4B5DC]">YOUR SCORE</p>
            <p className="mt-1 font-pixel text-2xl text-[#F8F5FF] tabular-nums">
              {guestTotal}{" "}
              <span className="font-mono text-sm text-[#C4B5DC]">
                / {maxPossible} PTS
              </span>
            </p>
          </div>
        )}

        {/* ONE Dominant Matte Brass CTA + Quiet Stone Share */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={() => {
              if (hasPass) {
                onStartRematch();
              } else {
                onOpenPaywall({
                  trigger: "duel_rematch",
                  hostName: duel.hostName,
                });
              }
            }}
            className="btn-brass flex w-full items-center justify-center px-4 py-3.5 font-pixel text-[9px] uppercase sm:text-[10px]"
          >
            <span>
              ⚔️ SEND REMATCH (1v1) {hasPass ? ">>" : "🔒"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShareDuelCard}
            className="btn-stone flex w-full items-center justify-center px-4 py-2.5 font-pixel text-[8px] uppercase sm:text-[9px]"
          >
            <span>{shareStatus ?? "[ SHARE 1v1 RESULT CARD ]"}</span>
          </button>
        </div>
      </section>

      {/* 2. COMPACT SWIPEABLE / CLICKABLE HEAD-TO-HEAD FLASHCARDS */}
      <RoundFlashcardDeck
        results={guestResults}
        hasPass={hasPass}
        onOpenPaywall={onOpenPaywall}
        duelMeta={{
          hostName: duel.hostName,
          hasHostScores: duel.hasHostScores,
          spans: duel.spans,
        }}
      />

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-center gap-4 border-t border-[#4a2f86] pt-4 font-mono text-[11px] text-[#cdbcf0]">
        <button
          type="button"
          onClick={onPlayDaily}
          className="font-bold uppercase text-[#ff2d8f] hover:underline"
        >
          [ PLAY TODAY&apos;S DAILY RUN ]
        </button>
        <button
          type="button"
          onClick={onResetDemo}
          className="font-bold uppercase text-[#9f8bc9] hover:text-[#FF4757]"
        >
          [ Switch to Free / Reset Demo ]
        </button>
      </footer>
    </main>
  );
}
