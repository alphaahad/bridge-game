"use client";

import React, { useEffect, useState } from "react";
import { telemetry, type TelemetryEvent } from "@/lib/telemetry";

interface TelemetryDrawerProps {
  onResetDemo: () => void;
}

const EVENT_COLORS: Record<string, string> = {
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
      {/* Collapsed / Toggle Pill */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-sm border border-[#252B3B] bg-[#141822]/95 px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#F4F6FA] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors hover:border-[#00F59B]/60"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#00F59B] shadow-[0_0_6px_#00F59B]" />
        <span>POSTHOG LIVE</span>
        <span className="rounded-[2px] bg-[#0B0D12] px-1.5 py-0.5 text-[#00F59B] tabular-nums">
          {events.length}
        </span>
        <span className="text-[#8892A8]">{open ? "▾" : "▸"}</span>
      </button>

      {/* Expanded Drawer */}
      {open && (
        <div className="hardware-card mt-2 flex max-h-[76dvh] w-[356px] flex-col overflow-hidden rounded-sm">
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-[#252B3B] bg-[#0B0D12]/90 px-3 py-2 font-mono text-[10px]">
            <span className="font-bold tracking-[0.14em] text-[#8892A8] uppercase">
              LIVE EVENT STREAM (JSON)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => telemetry.clear()}
                className="text-[#8892A8] hover:text-[#F4F6FA]"
              >
                CLEAR
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="border border-[#FF4757]/60 bg-[#FF4757]/15 px-1.5 py-0.5 font-bold text-[#FF4757] hover:bg-[#FF4757]/25"
              >
                Switch to Free / Reset
              </button>
            </div>
          </div>

          {/* Event Feed */}
          <div className="flex-1 space-y-2 overflow-y-auto p-2.5 font-mono text-[10px]">
            {events.length === 0 ? (
              <p className="py-8 text-center text-[#8892A8]">
                Awaiting live events... Start a run to inspect telemetry.
              </p>
            ) : (
              events.map((ev) => {
                const color = EVENT_COLORS[ev.event] ?? "#94A3B8";
                return (
                  <div
                    key={ev.id}
                    className="rounded-sm border border-[#252B3B] bg-[#0B0D12]/90 p-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-bold tracking-[0.06em]"
                        style={{ color }}
                      >
                        {ev.event}
                      </span>
                      <span className="text-[9px] text-[#8892A8] tabular-nums">
                        {ev.timestamp.slice(11, 19)}
                      </span>
                    </div>
                    <pre className="mt-1 overflow-x-auto text-[9.5px] leading-relaxed text-[#8892A8]">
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
