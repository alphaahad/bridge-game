"use client";

import React, { useEffect, useState } from "react";

interface AppHeaderProps {
  streak: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLogoClick?: () => void;
  activePackCode?: string;
}

export function AppHeader({
  streak,
  soundEnabled,
  onToggleSound,
  onLogoClick,
  activePackCode,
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
      <header className="sticky top-0 z-40 w-full border-b border-[#252B3B] bg-[#0B0D12]/90 backdrop-blur-md">
        <div className="mx-auto flex h-13 max-w-xl items-center justify-between px-4">
          {/* Left: Monospace Wordmark + Live Signal LED */}
          <button
            type="button"
            onClick={onLogoClick}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
            aria-label="BRIDGE Home"
          >
            <span className="relative flex h-2.5 w-2.5 items-center justify-center">
              <span className="animate-signal-led h-2 w-2 rounded-full bg-[#00F59B]" />
            </span>
            <span className="font-mono text-sm font-bold tracking-[0.22em] text-[#F4F6FA] transition-colors group-hover:text-[#00F59B]">
              BRIDGE
            </span>
            {activePackCode && (
              <span className="hidden rounded-sm border border-[#252B3B] bg-[#141822] px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#8892A8] sm:inline-block">
                {activePackCode}
              </span>
            )}
          </button>

          {/* Right: Streak Badge + Sound + Fullscreen Hardware Controls */}
          <div className="flex items-center gap-1.5">
            {/* Daily Streak Badge */}
            <div
              className="flex h-8 items-center gap-1.5 rounded-sm border border-[#252B3B] bg-[#141822] px-2.5 font-mono text-xs font-semibold text-[#F4F6FA]"
              title="Daily Streak"
            >
              <span className="text-[13px] leading-none" aria-hidden="true">
                🔥
              </span>
              <span className="tabular-nums">{streak}</span>
            </div>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
              title={soundEnabled ? "Sound ON" : "Sound OFF"}
              className={`flex h-8 w-8 items-center justify-center rounded-sm border text-xs transition-colors ${
                soundEnabled
                  ? "border-[#252B3B] bg-[#141822] text-[#F4F6FA] hover:border-[#343D54]"
                  : "border-[#252B3B] bg-[#0B0D12] text-[#8892A8] hover:border-[#343D54]"
              }`}
            >
              <span aria-hidden="true">{soundEnabled ? "🔊" : "🔇"}</span>
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="flex h-8 w-8 items-center justify-center rounded-sm border border-[#252B3B] bg-[#141822] text-[#8892A8] transition-colors hover:border-[#343D54] hover:text-[#F4F6FA]"
            >
              {isFullscreen ? (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 2V6H2M10 2V6H14M6 14V10H2M10 14V10H14"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="square"
                  />
                </svg>
              ) : (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 6V2H6M14 6V2H10M2 10V14H6M14 10V14H10"
                    stroke="currentColor"
                    strokeWidth="1.5"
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
          className="fixed top-16 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-sm border border-[#FFB800]/50 bg-[#141822]/95 px-3.5 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#FFB800] uppercase">
                FULLSCREEN TIP • IOS SAFARI
              </p>
              <p className="text-xs leading-snug text-[#F4F6FA]">
                Tap <span className="font-mono text-[#00F59B]">Share</span> →{" "}
                <span className="font-semibold">Add to Home Screen</span> for
                edge-to-edge app mode.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIosToast(false)}
              className="font-mono text-xs text-[#8892A8] hover:text-[#F4F6FA]"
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
