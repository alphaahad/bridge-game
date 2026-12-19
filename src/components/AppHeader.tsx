"use client";

import React, { useEffect, useState } from "react";

interface AppHeaderProps {
  streak: number;
  soundEnabled: boolean;
  hasPass: boolean;
  onToggleSound: () => void;
  onOpenPaywall: () => void;
  onLogoClick?: () => void;
}

export function AppHeader({
  streak,
  soundEnabled,
  hasPass,
  onToggleSound,
  onOpenPaywall,
  onLogoClick,
}: AppHeaderProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iosToast, setIosToast] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  useEffect(() => {
    if (!iosToast) return;
    const timer = window.setTimeout(() => setIosToast(false), 4500);
    return () => window.clearTimeout(timer);
  }, [iosToast]);

  const handleToggleFullscreen = async () => {
    const isIOS =
      typeof navigator !== "undefined" &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

    const el = document.documentElement;
    if (isIOS || !el.requestFullscreen) {
      setIosToast(true);
      return;
    }

    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIosToast(true);
    }
  };

  return (
    <>
      <header
        className="sticky top-0 z-40 w-full border-b-2 backdrop-blur-md transition-colors duration-300"
        style={{
          backgroundColor: "color-mix(in srgb, var(--theme-bg) 92%, black)",
          borderColor: "var(--theme-border)",
        }}
      >
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between gap-2 px-3 sm:px-4">
          {/* Left: 16-Bit Pixel Wordmark + Persistent FREE / PRO Status Pill */}
          <div className="flex items-center gap-2">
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

            {/* Persistent Top-Bar Status Pill: [ FREE ] -> opens Paywall | [ ★ PRO ] */}
            {hasPass ? (
              <span
                title="BRIDGE PRO Pass Active"
                className="inline-flex items-center border-2 border-[#00F59B] bg-[#00F59B]/15 px-2 py-1 font-pixel text-[8px] text-[#00F59B] shadow-[0_2px_0_rgba(0,0,0,0.65)]"
              >
                ★ PRO
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenPaywall}
                title="Upgrade to BRIDGE PRO"
                className="pixel-btn inline-flex items-center border-[#F4C95D] bg-[#F4C95D]/15 px-2 py-1 font-pixel text-[8px] text-[#F4C95D] hover:bg-[#F4C95D]/25"
              >
                FREE
              </button>
            )}
          </div>

          {/* Right: Streak Badge + Sound + Fullscreen Arcade Buttons */}
          <div className="flex items-center gap-1.5">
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

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="flex h-8 w-8 items-center justify-center border-2 text-[#9BB0A8] transition-colors hover:text-[#F4F6FA]"
              style={{
                backgroundColor: "var(--theme-panel)",
                borderColor: "var(--theme-border)",
              }}
            >
              {isFullscreen ? (
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 2V6H2M10 2V6H14M6 14V10H2M10 14V10H14"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                </svg>
              ) : (
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 6V2H6M14 6V2H10M2 10V14H6M14 10V14H10"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* iOS Add to Home Screen Toast */}
      {iosToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 border-2 border-[#F4C95D] bg-[#0A221B]/95 px-3.5 py-2.5 shadow-[0_6px_0_rgba(0,0,0,0.75)] backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-pixel text-[8px] text-[#F4C95D] uppercase">
                FULLSCREEN TIP • IOS SAFARI
              </p>
              <p className="font-mono text-xs leading-snug text-[#F4F6FA]">
                Tap <span className="font-bold text-[#00F59B]">Share</span> →{" "}
                <span className="font-bold">Add to Home Screen</span> for
                edge-to-edge arcade mode.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIosToast(false)}
              className="font-mono text-xs text-[#9BB0A8] hover:text-[#F4F6FA]"
              aria-label="Dismiss tip"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
