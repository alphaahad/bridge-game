"use client";

import React, { useMemo, useState } from "react";
import type { DuelPayload } from "@/lib/duel";
import type { RoundResult } from "@/components/ActivePlayStage";
import type { PendingPaywallAction } from "@/components/PaywallModal";
import { SIGNAL_TIERS } from "@/lib/signals";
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
    () => duel.spans.reduce((s, sp) => s + sp.hostScore, 0),
    [duel.spans]
  );
  const margin = guestTotal - hostTotal;
  const theme = ARCADE_THEMES[duel.category] ?? ARCADE_THEMES.daily;

  const outcomeBanner =
    margin > 0
      ? { label: `🏆 VICTORY +${margin}`, color: "#00F59B" }
      : margin < 0
        ? { label: `💀 DEFEATED ${margin}`, color: "#FF4757" }
        : { label: "🤝 DEAD TIE", color: "#F4C95D" };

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
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-3 pt-4 pb-10 sm:px-4">
      {/* 1. HERO 1v1 DUEL SCORECARD */}
      <section
        aria-label="1v1 Duel Scorecard"
        className="pixel-card p-4 sm:p-5"
      >
        <div className="flex items-center justify-between font-pixel text-[8px] text-[#9BB0A8] uppercase">
          <span>⚔️ 1v1 GHOST DUEL • {theme.label}</span>
          <span className="border border-[#00F0FF] bg-[#00F0FF]/15 px-2 py-0.5 text-[#00F0FF]">
            GUEST PASS
          </span>
        </div>

        {/* Winner Crown Banner */}
        <div
          className="mt-3.5 border-2 bg-[#07120F] px-3 py-3 text-center"
          style={{
            borderColor: outcomeBanner.color,
            boxShadow: `0 0 24px -8px ${outcomeBanner.color}`,
          }}
        >
          <p
            className="font-pixel text-sm uppercase sm:text-base"
            style={{ color: outcomeBanner.color }}
          >
            {outcomeBanner.label}
          </p>
          <p className="mt-1 font-mono text-xs text-[#9BB0A8]">
            {margin > 0
              ? `You out-bridged ${duel.hostName} across ${duel.spans.length} rounds!`
              : margin < 0
                ? `${duel.hostName}'s ghost took the crown this match.`
                : `Deadlocked with ${duel.hostName} to the exact point.`}
          </p>
        </div>

        {/* Side-by-Side Total Scoreboard */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-center">
          <div className="border-2 border-[#00F59B]/60 bg-[#07120F] p-3">
            <p className="font-pixel text-[8px] text-[#9BB0A8]">YOU</p>
            <p className="mt-1 font-pixel text-2xl text-[#F4F6FA] tabular-nums">
              {guestTotal}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-[#00F59B]">
              / {duel.spans.length * 100} PTS
            </p>
          </div>
          <div className="border-2 border-[var(--theme-border)] bg-[#07120F] p-3">
            <p className="truncate font-pixel text-[8px] text-[#9BB0A8]">
              {duel.hostName}
            </p>
            <p className="mt-1 font-pixel text-2xl text-[#F4F6FA] tabular-nums">
              {hostTotal}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-[#F4C95D]">
              / {duel.spans.length * 100} PTS
            </p>
          </div>
        </div>

        {/* PRIMARY CTA: PAY-TO-RETALIATE REMATCH DUEL */}
        <div className="mt-4 space-y-2.5">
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
            className="pixel-btn flex w-full items-center justify-center border-[#F4C95D] bg-[#F4C95D] px-4 py-3.5 font-pixel text-[9px] text-[#081210] uppercase sm:text-[10px]"
          >
            <span>
              ⚔️ SEND REMATCH DUEL {hasPass ? ">>" : "🔒"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShareDuelCard}
            className="pixel-btn flex w-full items-center justify-center border-[#00F59B] bg-[#00F59B]/15 px-4 py-2.5 font-pixel text-[8px] text-[#00F59B] uppercase sm:text-[9px]"
          >
            <span>{shareStatus ?? "[ SHARE 1v1 RESULT CARD ]"}</span>
          </button>
        </div>
      </section>

      {/* 2. FULL 5-ROUND SIDE-BY-SIDE BREAKDOWN */}
      <section aria-label="5-Round Side-by-Side Breakdown" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5 font-pixel text-[8px] text-[#9BB0A8] uppercase">
          <span>5-ROUND HEAD-TO-HEAD</span>
          <span>YOU VS {duel.hostName}</span>
        </div>

        {guestResults.map((r, idx) => {
          const hostSpan = duel.spans[idx];
          const guestCfg = SIGNAL_TIERS[r.tier];
          const hostCfg = hostSpan
            ? SIGNAL_TIERS[hostSpan.hostTier]
            : SIGNAL_TIERS.BROKEN;

          return (
            <div key={`${r.pair.id}-${idx}`} className="pixel-card p-3">
              <div className="flex items-center justify-between font-mono text-xs font-bold text-[#F4F6FA]">
                <span>
                  {idx + 1}. {r.pair.left} ↔ {r.pair.right}
                </span>
                <span
                  className="text-[10px]"
                  style={{
                    color:
                      r.score > (hostSpan?.hostScore ?? 0)
                        ? "#00F59B"
                        : r.score < (hostSpan?.hostScore ?? 0)
                          ? "#FF4757"
                          : "#F4C95D",
                  }}
                >
                  {r.score > (hostSpan?.hostScore ?? 0)
                    ? "YOU WON"
                    : r.score < (hostSpan?.hostScore ?? 0)
                      ? `${duel.hostName} WON`
                      : "TIE"}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div
                  className="border-2 bg-[#07120F] p-2"
                  style={{ borderColor: guestCfg.color }}
                >
                  <p className="text-[9px] text-[#9BB0A8]">YOU</p>
                  <p
                    className="truncate font-bold uppercase"
                    style={{ color: guestCfg.color }}
                  >
                    {r.answer || "TIME OUT"} • {r.score}
                  </p>
                </div>
                <div
                  className="border-2 bg-[#07120F] p-2"
                  style={{ borderColor: hostCfg.color }}
                >
                  <p className="truncate text-[9px] text-[#9BB0A8]">
                    {duel.hostName}
                  </p>
                  <p
                    className="truncate font-bold uppercase"
                    style={{ color: hostCfg.color }}
                  >
                    {hostSpan?.hostAnswer || "TIME OUT"} •{" "}
                    {hostSpan?.hostScore ?? 0}
                  </p>
                </div>
              </div>

              <p className="mt-1.5 font-mono text-[11px] leading-snug text-[#9BB0A8]">
                {r.verdict}
              </p>
            </div>
          );
        })}
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-center gap-4 border-t-2 border-[var(--theme-border)]/70 pt-4 font-mono text-[11px] text-[#9BB0A8]">
        <button
          type="button"
          onClick={onPlayDaily}
          className="font-bold uppercase text-[#F4C95D] hover:underline"
        >
          [ PLAY TODAY&apos;S DAILY RUN ]
        </button>
        <button
          type="button"
          onClick={onResetDemo}
          className="font-bold uppercase text-[#FF4757]/90 hover:text-[#FF4757]"
        >
          [ Switch to Free / Reset Demo ]
        </button>
      </footer>
    </main>
  );
}
