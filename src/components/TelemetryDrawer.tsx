"use client";

import React, { useEffect, useState } from "react";
import { telemetry, type TelemetryEvent } from "@/lib/telemetry";

interface TelemetryDrawerProps {
  onResetDemo: () => void;
}

const EVENT_COLORS: Record<string, string> = {
  home_viewed: "#C4B5DC",
  home_play_clicked: "#FF2E93",
  home_mode_preview_clicked: "#38BDF8",
  optional_practice_started: "#FF2E93",
  optional_practice_completed: "#00F59B",
  onboarding_started: "#F4C95D",
  onboarding_hint_tapped: "#38BDF8",
  onboarding_completed: "#00F59B",
  onboarding_skipped: "#94A3B8",
  home_bridge_graphic_clicked: "#F4C95D",
  run_started: "#38BDF8",
  span_submitted: "#94A3B8",
  span_scored: "#00F59B",
  guardrail_triggered: "#FF4757",
  share_card_exported: "#00F59B",
  challenge_link_copied: "#38BDF8",
  duel_link_created: "#00F0FF",
  duel_accepted: "#F4C95D",
  duel_completed: "#00F59B",
  paywall_viewed: "#FFB800",
  ppp_region_toggled: "#A855F7",
  checkout_completed: "#00F59B",
  vault_key_restored: "#00F59B",
};

export function TelemetryDrawer({ onResetDemo }: TelemetryDrawerProps) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<TelemetryEvent[]>([]);

  useEffect(() => {
    return telemetry.subscribe(setEvents);
  }, []);

  return (
    <aside
      aria-label="Live PostHog Telemetry Drawer"
      className="fixed top-16 right-4 z-40 hidden flex-col items-end lg:flex"
    >
      {/* Collapsed / Toggle Pill (Quiet Stone) */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn-stone flex items-center gap-2 px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.12em] uppercase"
      >
        <span className="h-1.5 w-1.5 bg-[#FF2E93]" />
        <span>POSTHOG LIVE</span>
        <span className="bg-[#130722] px-1.5 py-0.5 text-[#FF2E93] tabular-nums">
          {events.length}
        </span>
        <span className="text-[#C4B5DC]">{open ? "▾" : "▸"}</span>
      </button>

      {/* Expanded Drawer */}
      {open && (
        <div className="pixel-card mt-2 flex max-h-[76dvh] w-[320px] flex-col overflow-hidden">
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-[#4D2480] bg-[#130722] px-3 py-2 font-mono text-[10px]">
            <span className="font-bold tracking-[0.12em] text-[#C4B5DC] uppercase">
              LIVE EVENTS
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => telemetry.clear()}
                className="text-[#C4B5DC] hover:text-[#F8F5FF]"
              >
                CLEAR
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="border border-[#592B94] bg-[#36175E] px-1.5 py-0.5 font-bold text-[#F8F5FF] hover:border-[#FF4757] hover:text-[#FF4757]"
              >
                Switch to Free / Reset
              </button>
            </div>
          </div>

          {/* Event Feed */}
          <div className="flex-1 space-y-2 overflow-y-auto p-2.5 font-mono text-[10px]">
            {events.length === 0 ? (
              <p className="py-8 text-center text-[#9B87BC]">
                Awaiting live events... Start a run to inspect telemetry.
              </p>
            ) : (
              events.map((ev) => {
                const color = EVENT_COLORS[ev.event] ?? "#94A3B8";
                return (
                  <div
                    key={ev.id}
                    className="border border-[#3D1A69] bg-[#130722] p-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-bold tracking-[0.04em]"
                        style={{ color }}
                      >
                        {ev.event}
                      </span>
                      <span className="text-[9px] text-[#9B87BC] tabular-nums">
                        {ev.timestamp.slice(11, 19)}
                      </span>
                    </div>
                    <pre className="mt-1 overflow-x-auto text-[9.5px] leading-relaxed text-[#C4B5DC]">
                      {JSON.stringify(ev.properties, null, 2)}
                    </pre>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
