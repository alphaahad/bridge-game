"use client";

import React from "react";

export type HeaderVariant = "default" | "warmup" | "playing";

interface AppHeaderProps {
  variant?: HeaderVariant;
  streak: number;
  soundEnabled: boolean;
  hasPass: boolean;
  onToggleSound: () => void;
  onOpenPaywall: () => void;
  onLogoClick?: () => void;
}

export function AppHeader({
  variant = "default",
  streak,
  soundEnabled,
  hasPass,
  onToggleSound,
  onOpenPaywall,
  onLogoClick,
}: AppHeaderProps) {
  const isMinimal = variant === "warmup" || variant === "playing";

  return (
    <header
      className="sticky top-0 z-40 w-full border-b backdrop-blur-md transition-colors duration-300"
      style={{
        backgroundColor: "color-mix(in srgb, var(--theme-bg) 94%, black)",
        borderColor: "var(--theme-border)",
      }}
    >
      <div className="mx-auto flex h-13 max-w-xl items-center justify-between gap-2 px-3 sm:px-4">
        {/* Left: Console Graphite Wordmark + Single Brass Focal Dot */}
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex items-center gap-2 text-left focus:outline-none"
          aria-label="BRIDGE Home"
        >
          <span
            className="inline-block h-2 w-2 shrink-0"
            style={{ backgroundColor: "var(--theme-accent)" }}
          />
          <span className="font-pixel text-[11px] tracking-[0.12em] text-[#F2EDE4] transition-colors group-hover:text-[#E0AF4B] sm:text-xs">
            BRIDGE
          </span>
        </button>

        {/* Right: Minimal during Warm-Up & Active Play; Streak (>0) + Sound + FREE/PRO on Home/Verdict */}
        <div className="flex items-center gap-1.5">
          {!isMinimal && streak > 0 && (
            <div
              className="flex h-8 items-center gap-1 border border-[#36322D] bg-[#211F1C] px-2 font-mono text-xs font-bold text-[#F2EDE4]"
              title="Daily Streak"
            >
              <span className="text-[12px] leading-none" aria-hidden="true">
                🔥
              </span>
              <span className="tabular-nums">{streak}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={
              soundEnabled ? "Mute sound effects" : "Enable sound effects"
            }
            title={soundEnabled ? "Sound ON" : "Sound OFF"}
            className="flex h-8 w-8 items-center justify-center border border-[#36322D] bg-[#211F1C] text-xs text-[#F2EDE4] transition-colors hover:border-[#4E4840] hover:bg-[#282521]"
          >
            <span aria-hidden="true">{soundEnabled ? "🔊" : "🔇"}</span>
          </button>

          {!isMinimal &&
            (hasPass ? (
              <span
                title="BRIDGE PRO Pass Active"
                className="inline-flex h-8 items-center gap-1.5 border border-[#36322D] bg-[#191715] px-2.5 font-pixel text-[8px] text-[#F2EDE4]"
              >
                <span className="text-[#E0AF4B]">★</span> PRO
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenPaywall}
                title="Upgrade to BRIDGE PRO"
                className="btn-stone inline-flex h-8 items-center gap-1.5 px-2.5 font-pixel text-[8px] text-[#F2EDE4]"
              >
                <span className="inline-block h-1.5 w-1.5 bg-[#E0AF4B]" />
                FREE
              </button>
            ))}
        </div>
      </div>
    </header>
  );
}
