"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { DuelSpan } from "@/lib/duel";
import { SIGNAL_TIERS } from "@/lib/signals";
import { telemetry } from "@/lib/telemetry";
import type { RoundResult } from "@/components/ActivePlayStage";
import type { PendingPaywallAction } from "@/components/PaywallModal";

interface RoundFlashcardDeckProps {
  results: RoundResult[];
  hasPass: boolean;
  onOpenPaywall: (action: PendingPaywallAction) => void;
  onRedeemSpan?: (roundIndex: number) => void;
  /** Optional 1v1 Ghost Duel data — renders YOU vs HOST side-by-side when host played */
  duelMeta?: {
    hostName: string;
    hasHostScores: boolean;
    spans: DuelSpan[];
  };
}

export function RoundFlashcardDeck({
  results,
  hasPass,
  onOpenPaywall,
  onRedeemSpan,
  duelMeta,
}: RoundFlashcardDeckProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const scrollDebounceRef = useRef<number | null>(null);
  const programmaticUntilRef = useRef<number>(0);
  const lastTrackedIdxRef = useRef<number>(0);

  const count = results.length;
  const safeActiveIdx = Math.min(activeIdx, Math.max(0, count - 1));

  const navigateToCard = useCallback(
    (nextIdx: number, method: "pill" | "arrow") => {
      const clamped = Math.max(0, Math.min(count - 1, nextIdx));
      const rail = railRef.current;
      const card = cardRefs.current[clamped];

      setActiveIdx(clamped);
      lastTrackedIdxRef.current = clamped;
      programmaticUntilRef.current = Date.now() + 450;

      if (rail && card) {
        const targetLeft = Math.max(0, card.offsetLeft - rail.offsetLeft);
        rail.scrollTo({ left: targetLeft, behavior: "smooth" });
      }

      telemetry.track("result_card_viewed", {
        roundIndex: clamped,
        method,
      });
    },
    [count]
  );

  const handleRailScroll = useCallback(() => {
    if (Date.now() < programmaticUntilRef.current) return;
    if (scrollDebounceRef.current !== null) {
      window.clearTimeout(scrollDebounceRef.current);
    }
    scrollDebounceRef.current = window.setTimeout(() => {
      const rail = railRef.current;
      if (!rail || cardRefs.current.length === 0) return;

      const railLeft = rail.scrollLeft + rail.offsetLeft;
      let closestIdx = 0;
      let closestDist = Number.POSITIVE_INFINITY;

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const dist = Math.abs(el.offsetLeft - railLeft);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });

      setActiveIdx(closestIdx);
      if (closestIdx !== lastTrackedIdxRef.current) {
        lastTrackedIdxRef.current = closestIdx;
        telemetry.track("result_card_viewed", {
          roundIndex: closestIdx,
          method: "swipe",
        });
      }
    }, 85);
  }, []);

  useEffect(() => {
    return () => {
      if (scrollDebounceRef.current !== null) {
        window.clearTimeout(scrollDebounceRef.current);
      }
    };
  }, []);

  if (count === 0) return null;

  return (
    <section
      aria-label={duelMeta ? "Head-to-Head Flashcards" : "Round Flashcard Deck"}
      className="min-w-0 max-w-full space-y-2.5"
    >
      {/* Header Row: Title + Compact < X / 5 > Stepper */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="font-pixel text-[8px] text-[#cdbcf0] uppercase">
          {duelMeta
            ? `${count}-ROUND HEAD-TO-HEAD`
            : `${count}-ROUND FLASHCARDS`}
        </span>

        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          {!duelMeta && (
            <span
              className={`mr-1 hidden text-[10px] font-bold sm:inline ${
                hasPass ? "text-[#3df0b0]" : "text-[#9f8bc9]"
              }`}
            >
              {hasPass ? "★ PRO" : "SWIPE / TAP"}
            </span>
          )}
          <button
            type="button"
            onClick={() => navigateToCard(safeActiveIdx - 1, "arrow")}
            disabled={safeActiveIdx <= 0}
            aria-label="Previous round card"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border border-[#4a2f86] bg-[#1a0b3c] font-bold text-[#f3eaff] transition-colors hover:border-[#ff2d8f] disabled:cursor-not-allowed disabled:opacity-35"
          >
            &lt;
          </button>
          <span className="min-w-[42px] text-center font-bold text-[#f3eaff] tabular-nums">
            {safeActiveIdx + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => navigateToCard(safeActiveIdx + 1, "arrow")}
            disabled={safeActiveIdx >= count - 1}
            aria-label="Next round card"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border border-[#4a2f86] bg-[#1a0b3c] font-bold text-[#f3eaff] transition-colors hover:border-[#ff2d8f] disabled:cursor-not-allowed disabled:opacity-35"
          >
            &gt;
          </button>
        </div>
      </div>

      {/* 5 Clickable Round Selector Pills (Color-coded + Numeric Score + Lock Dot when <100 & Free) */}
      <div
        className="grid grid-cols-5 gap-1.5"
        role="tablist"
        aria-label="Select round flashcard"
      >
        {results.map((r, idx) => {
          const cfg = SIGNAL_TIERS[r.tier];
          const isActive = idx === safeActiveIdx;
          const showLockDot = !duelMeta && !hasPass && r.score < 100;

          return (
            <button
              key={`pill-${r.pair.id}-${idx}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => navigateToCard(idx, "pill")}
              className={`relative flex cursor-pointer items-center justify-center gap-1 border px-1 py-1.5 font-mono text-[10px] font-bold transition-all sm:text-[11px] ${
                isActive ? "bg-[#2b124c]" : "bg-[#0e0620]/90 hover:bg-[#1a0b3c]"
              }`}
              style={{
                borderColor: isActive ? "#ff2d8f" : cfg.badgeBorderColor,
                boxShadow: isActive ? "0 0 0 1px #ff2d8f" : undefined,
              }}
            >
              <span className="text-[#cdbcf0]">R{idx + 1}·</span>
              <span
                className="tabular-nums"
                style={{ color: cfg.badgeTextColor }}
              >
                {r.score}
              </span>
              {showLockDot && (
                <span
                  aria-label="Genius answer locked"
                  title="Unlock 100-pt answer"
                  className="ml-0.5 inline-block h-1.5 w-1.5 shrink-0 bg-[#ffc857]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Horizontal CSS Scroll-Snap Rail (88% mobile peek / 100% desktop) */}
      <div
        ref={railRef}
        onScroll={handleRailScroll}
        className="no-scrollbar flex w-full snap-x snap-mandatory gap-3 overflow-x-auto pb-1"
      >
        {results.map((r, idx) => {
          const cfg = SIGNAL_TIERS[r.tier];
          const isRedeemable = r.score === 0 || r.score === 15;
          const geniusBridge =
            r.idealGeniusBridge || r.pair.sampleGeniusAnswer;
          const geniusWhy = r.idealGeniusWhy || r.pair.sampleGeniusWhy;
          const showGeniusHook = r.score < 100 && Boolean(geniusBridge);

          const hostSpan = duelMeta?.spans[idx];
          const showHostComparison =
            Boolean(duelMeta?.hasHostScores) &&
            Boolean(hostSpan?.hostTier) &&
            typeof hostSpan?.hostScore === "number";
          const hostCfg =
            showHostComparison && hostSpan?.hostTier
              ? SIGNAL_TIERS[hostSpan.hostTier]
              : SIGNAL_TIERS.BROKEN;
          const duelWinnerLabel =
            duelMeta && showHostComparison && hostSpan
              ? r.score > (hostSpan.hostScore ?? 0)
                ? { text: "YOU WON", color: "#3df0b0" }
                : r.score < (hostSpan.hostScore ?? 0)
                  ? { text: `${duelMeta.hostName} WON`, color: "#FF4757" }
                  : { text: "TIE", color: "#ffc857" }
              : null;

          return (
            <article
              key={`card-${r.pair.id}-${idx}`}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`pixel-card flex w-[88%] shrink-0 snap-start flex-col justify-between p-3.5 sm:w-full sm:p-4 lg:p-5 ${
                duelMeta
                  ? "min-h-[272px] sm:min-h-[260px]"
                  : "min-h-[256px] sm:min-h-[244px]"
              }`}
            >
              {/* Top Section: Round Header + Mini Bridge + AI Verdict */}
              <div className="space-y-2.5">
                {/* Round Header Strip */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#cdbcf0]">
                      ROUND {idx + 1}/{count}
                    </span>
                    <span
                      className="border px-1.5 py-0.5 font-pixel text-[7px] uppercase"
                      style={{
                        color: cfg.badgeTextColor,
                        borderColor: cfg.badgeBorderColor,
                        backgroundColor: cfg.bgTint,
                      }}
                    >
                      {cfg.label}
                    </span>
                  </div>

                  {duelWinnerLabel ? (
                    <span
                      className="font-mono text-[11px] font-bold uppercase"
                      style={{ color: duelWinnerLabel.color }}
                    >
                      {duelWinnerLabel.text}
                    </span>
                  ) : (
                    <span
                      className="font-pixel text-[10px] tabular-nums"
                      style={{ color: cfg.badgeTextColor }}
                    >
                      {r.score} PTS
                    </span>
                  )}
                </div>

                {/* Mini Bridge Readout: YOU vs HOST when host played, else clean bridge readout */}
                {duelMeta && showHostComparison && hostSpan ? (
                  <div className="space-y-2">
                    <div className="border border-[#3c2270] bg-[#0b0516] px-2.5 py-2 text-center font-mono text-xs font-bold break-normal text-[#f3eaff]">
                      {r.pair.left}{" "}
                      <span className="text-[#6b4fa8]">↔</span>{" "}
                      {r.pair.right}
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                      <div
                        className="border bg-[#0b0516] p-2"
                        style={{ borderColor: cfg.badgeBorderColor }}
                      >
                        <div className="flex items-center justify-between text-[9px] text-[#9f8bc9]">
                          <span>YOU</span>
                          <span style={{ color: cfg.badgeTextColor }}>
                            {r.score}
                          </span>
                        </div>
                        <p
                          className="mt-0.5 truncate font-bold uppercase"
                          style={{ color: cfg.badgeTextColor }}
                        >
                          {r.answer || "TIME OUT"}
                        </p>
                      </div>
                      <div
                        className="border bg-[#0b0516] p-2"
                        style={{ borderColor: hostCfg.badgeBorderColor }}
                      >
                        <div className="flex items-center justify-between text-[9px] text-[#9f8bc9]">
                          <span className="truncate">{duelMeta.hostName}</span>
                          <span style={{ color: hostCfg.badgeTextColor }}>
                            {hostSpan.hostScore ?? 0}
                          </span>
                        </div>
                        <p
                          className="mt-0.5 truncate font-bold uppercase"
                          style={{ color: hostCfg.badgeTextColor }}
                        >
                          {hostSpan.hostAnswer || "TIME OUT"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 border border-[#3c2270] bg-[#0b0516] px-2.5 py-2.5 font-mono text-xs break-normal">
                    <span className="font-bold text-[#f3eaff]">
                      {r.pair.left}
                    </span>
                    <span className="text-[#6b4fa8]">──[</span>
                    <span
                      className="font-bold uppercase"
                      style={{ color: cfg.badgeTextColor }}
                    >
                      {r.answer || "TIME OUT"}
                    </span>
                    <span className="text-[#6b4fa8]">]──</span>
                    <span className="font-bold text-[#f3eaff]">
                      {r.pair.right}
                    </span>
                  </div>
                )}

                {/* AI Judge Verdict */}
                <p className="font-mono text-xs leading-relaxed text-[#cdbcf0]">
                  {r.verdict}
                </p>
              </div>

              {/* Bottom Section: Inline 100-Pt Genius Link + Retry Round Hook */}
              <div className="mt-3 space-y-2 border-t border-[#3c2270] pt-2.5">
                {!duelMeta && showGeniusHook && (
                  hasPass ? (
                    <div className="border border-[#3c2270] bg-[#0b0516] px-2.5 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-mono text-[11px]">
                        <span className="text-[#cdbcf0]">
                          💡 100-PT GENIUS ANSWER:
                        </span>
                        <span className="font-bold text-[#3df0b0] uppercase">
                          {geniusBridge}
                        </span>
                      </div>
                      {geniusWhy && (
                        <p className="mt-1 font-mono text-[11px] leading-snug text-[#f3eaff]/90">
                          {geniusWhy}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPaywall({ trigger: "genius_answers" })
                      }
                      className="group flex w-full cursor-pointer items-center justify-between gap-2 border border-[#3c2270] bg-[#0b0516] px-2.5 py-2 text-left font-mono text-[11px] transition-colors hover:border-[#6b4fa8]"
                    >
                      <span className="text-[#cdbcf0] group-hover:text-[#f3eaff]">
                        💡 100-PT GENIUS ANSWER:
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span
                          className="bg-[#36175E] px-2 py-0.5 text-[#f3eaff] blur-[4px] select-none"
                          aria-hidden="true"
                        >
                          ████████
                        </span>
                        <span className="text-[#ffc857]">🔒</span>
                      </span>
                    </button>
                  )
                )}

                {!duelMeta && !showGeniusHook && r.score === 100 && (
                  <div className="flex items-center justify-between border border-[#3df0b0]/40 bg-[#3df0b0]/10 px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#3df0b0]">
                    <span>⚡ MAX 100-PT GENIUS SPAN</span>
                    <span>100 / 100</span>
                  </div>
                )}

                {!duelMeta && isRedeemable && onRedeemSpan && (
                  <button
                    type="button"
                    onClick={() => {
                      if (hasPass) {
                        onRedeemSpan(idx);
                      } else {
                        onOpenPaywall({ trigger: "redeem", spanIndex: idx });
                      }
                    }}
                    className="btn-stone flex w-full cursor-pointer items-center justify-center gap-1.5 py-1.5 font-mono text-[11px] font-bold uppercase"
                  >
                    <span>🔄 RETRY ROUND {hasPass ? ">>" : "🔒"}</span>
                  </button>
                )}

                {duelMeta && geniusBridge && (
                  <div className="border border-[#3c2270] bg-[#0b0516] px-2.5 py-1.5 font-mono text-[11px]">
                    {hasPass ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[#cdbcf0]">
                          💡 100-PT GENIUS ANSWER:
                        </span>
                        <span className="font-bold text-[#3df0b0] uppercase">
                          {geniusBridge}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPaywall({ trigger: "genius_answers" })
                        }
                        className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
                      >
                        <span className="text-[#cdbcf0]">
                          💡 100-PT GENIUS ANSWER:
                        </span>
                        <span className="text-[#ffc857]">UNLOCK 🔒</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
