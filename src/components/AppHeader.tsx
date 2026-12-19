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
      className="sticky top-0 z-40 w-full border-b-2 backdrop-blur-md transition-colors duration-300"
      style={{
        backgroundColor: "color-mix(in srgb, var(--theme-bg) 92%, black)",
        borderColor: "var(--theme-border)",
      }}
    >
      <div className="mx-auto flex h-13 max-w-xl items-center justify-between gap-2 px-3 sm:px-4">
        {/* Left: 16-Bit Pixel Wordmark */}
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex items-center gap-2 text-left focus:outline-none"
          aria-label="BRIDGE Home"
        >
          <span
            className="animate-signal-led inline-block h-2.5 w-2.5 shrink-0"
            style={{
              backgroundColor: "var(--theme-accent)",
              boxShadow: "0 0 8px var(--theme-accent)",
            }}
          />
          <span className="font-pixel text-[11px] tracking-[0.12em] text-[#F4F6FA] transition-colors group-hover:text-[var(--theme-accent)] sm:text-xs">
            BRIDGE
          </span>
        </button>

        {/* Right: Minimal during Warm-Up & Active Play; Streak + Sound + FREE/PRO on Home/Verdict */}
        <div className="flex items-center gap-1.5">
          {!isMinimal && (
            <div
              className="flex h-8 items-center gap-1 border-2 px-2 font-mono text-xs font-bold text-[#F4F6FA]"
              style={{
                backgroundColor: "var(--theme-panel)",
                borderColor: "var(--theme-border)",
              }}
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
            className="flex h-8 w-8 items-center justify-center border-2 text-xs transition-colors"
            style={{
              backgroundColor: soundEnabled
                ? "var(--theme-panel)"
                : "var(--theme-bg)",
              borderColor: "var(--theme-border)",
            }}
          >
            <span aria-hidden="true">{soundEnabled ? "🔊" : "🔇"}</span>
          </button>

          {!isMinimal &&
            (hasPass ? (
              <span
                title="BRIDGE PRO Pass Active"
                className="inline-flex h-8 items-center border-2 border-[#00F59B] bg-[#00F59B]/15 px-2 font-pixel text-[8px] text-[#00F59B] shadow-[0_2px_0_rgba(0,0,0,0.65)]"
              >
                ★ PRO
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenPaywall}
                title="Upgrade to BRIDGE PRO"
                className="pixel-btn inline-flex h-8 items-center border-[#F4C95D] bg-[#F4C95D]/15 px-2 font-pixel text-[8px] text-[#F4C95D] hover:bg-[#F4C95D]/25"
              >
                FREE
              </button>
            ))}
        </div>
      </div>
    </header>
  );
}
