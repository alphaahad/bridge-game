"use client";

import React, { useEffect, useState } from "react";
import { telemetry, type TelemetryEvent } from "@/lib/telemetry";
import { HERO_THEMES, type SkySlot } from "@/components/hero/heroThemes";
import { HERO_PAIRS, type HeroPairId } from "@/components/hero/spritePairs";

interface TelemetryDrawerProps {
  onResetDemo: () => void;
  skySlot: SkySlot;
  onSkySlotChange: (slot: SkySlot) => void;
  homePairId: HeroPairId;
  onHomePairChange: (pairId: HeroPairId) => void;
  dayOffset: number;
  dailyNumber: number;
  dailyDateLabel: string;
  onDayOffsetChange: (nextOffset: number) => void;
  autoOpenDebug?: boolean;
}

const SKY_SLOTS: SkySlot[] = ["midnight", "dawn", "dusk", "evening"];

const EVENT_COLORS: Record<string, string> = {
  home_viewed: "#cdbcf0",
  home_play_clicked: "#ff2d8f",
  home_mode_preview_clicked: "#38BDF8",
  optional_practice_started: "#ff2d8f",
  optional_practice_completed: "#3df0b0",
  onboarding_started: "#F4C95D",
  onboarding_hint_tapped: "#38BDF8",
  onboarding_completed: "#3df0b0",
  onboarding_skipped: "#94A3B8",
  home_bridge_graphic_clicked: "#F4C95D",
  run_started: "#38BDF8",
  span_submitted: "#94A3B8",
  span_scored: "#3df0b0",
  guardrail_triggered: "#FF4757",
  result_card_viewed: "#A855F7",
  share_card_exported: "#3df0b0",
  challenge_link_copied: "#38BDF8",
  duel_link_created: "#00F0FF",
  duel_accepted: "#F4C95D",
  duel_completed: "#3df0b0",
  paywall_viewed: "#FFB800",
  ppp_region_toggled: "#A855F7",
  checkout_completed: "#3df0b0",
  vault_key_restored: "#3df0b0",
};

export function TelemetryDrawer({
  onResetDemo,
  skySlot,
  onSkySlotChange,
  homePairId,
  onHomePairChange,
  dayOffset,
  dailyNumber,
  dailyDateLabel,
  onDayOffsetChange,
  autoOpenDebug = false,
}: TelemetryDrawerProps) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<TelemetryEvent[]>([]);

  useEffect(() => {
    return telemetry.subscribe(setEvents);
  }, []);

  useEffect(() => {
    if (!autoOpenDebug) return;
    const t = window.setTimeout(() => setOpen(true), 0);
    return () => window.clearTimeout(t);
  }, [autoOpenDebug]);

  return (
    <aside
      aria-label="Live PostHog Telemetry Drawer"
      className="fixed right-4 bottom-4 z-40 hidden flex-col items-end lg:flex"
    >
      {/* Expanded Drawer (renders cleanly above bottom-right toggle pill) */}
      {open && (
        <div className="pixel-card mb-2 flex max-h-[76dvh] w-[332px] flex-col overflow-hidden">
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-[#4a2f86] bg-[#0b0516] px-3 py-2 font-mono text-[10px]">
            <span className="font-bold tracking-[0.12em] text-[#cdbcf0] uppercase">
              LIVE EVENTS &amp; QA
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => telemetry.clear()}
                className="text-[#cdbcf0] hover:text-[#f3eaff]"
              >
                CLEAR
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="border border-[#592B94] bg-[#36175E] px-1.5 py-0.5 font-bold text-[#f3eaff] hover:border-[#FF4757] hover:text-[#FF4757]"
              >
                Reset Free
              </button>
            </div>
          </div>

          {/* QA Preview Controls (Desktop Telemetry Drawer Only) */}
          <div className="space-y-2.5 border-b border-[#4a2f86] bg-[#12081f] p-2.5 font-mono text-[10px]">
            <div>
              <div className="mb-1 flex items-center justify-between text-[9px] tracking-[0.1em] text-[#9f8bc9] uppercase">
                <span>SKY SLOT</span>
                <span className="text-[#cdbcf0]">
                  {HERO_THEMES[skySlot].hours}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {SKY_SLOTS.map((slot) => {
                  const active = slot === skySlot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onSkySlotChange(slot)}
                      className={`border px-1 py-1 text-[9px] font-bold uppercase transition-colors ${
                        active
                          ? "border-[#ff2d8f] bg-[#421b6d] text-white"
                          : "border-[#3c2270] bg-[#0b0516] text-[#cdbcf0] hover:border-[#6b4fa8]"
                      }`}
                    >
                      {HERO_THEMES[slot].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[9px] tracking-[0.1em] text-[#9f8bc9] uppercase">
                HOME PAIR
              </div>
              <div className="grid grid-cols-2 gap-1">
                {HERO_PAIRS.map((pair) => {
                  const active = pair.id === homePairId;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      onClick={() => onHomePairChange(pair.id)}
                      className={`truncate border px-1.5 py-1 text-[9px] font-bold uppercase transition-colors ${
                        active
                          ? "border-[#3df0b0] bg-[#1a0b3c] text-[#3df0b0]"
                          : "border-[#3c2270] bg-[#0b0516] text-[#cdbcf0] hover:border-[#6b4fa8]"
                      }`}
                    >
                      {pair.leftWord} ↔ {pair.rightWord}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[9px] tracking-[0.1em] text-[#9f8bc9] uppercase">
                <span>DAILY SCHEDULE (14-DAY)</span>
                {dayOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => onDayOffsetChange(0)}
                    className="text-[#3df0b0] underline"
                  >
                    Today
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => onDayOffsetChange(dayOffset - 1)}
                  className="border border-[#3c2270] bg-[#0b0516] px-2 py-1 text-[9px] font-bold text-[#f3eaff] hover:border-[#ff2d8f]"
                >
                  &lt;&lt; PREV DAY
                </button>
                <span className="text-center text-[9.5px] font-bold text-[#f3eaff] tabular-nums">
                  #{dailyNumber} · {dailyDateLabel}
                </span>
                <button
                  type="button"
                  onClick={() => onDayOffsetChange(dayOffset + 1)}
                  className="border border-[#3c2270] bg-[#0b0516] px-2 py-1 text-[9px] font-bold text-[#f3eaff] hover:border-[#ff2d8f]"
                >
                  NEXT DAY &gt;&gt;
                </button>
              </div>
            </div>
          </div>

          {/* Event Feed */}
          <div className="flex-1 space-y-2 overflow-y-auto p-2.5 font-mono text-[10px]">
            {events.length === 0 ? (
              <p className="py-8 text-center text-[#9f8bc9]">
                Awaiting live events... Start a run to inspect telemetry.
              </p>
            ) : (
              events.map((ev) => {
                const color = EVENT_COLORS[ev.event] ?? "#94A3B8";
                return (
                  <div
                    key={ev.id}
                    className="border border-[#3c2270] bg-[#0b0516] p-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-bold tracking-[0.04em]"
                        style={{ color }}
                      >
                        {ev.event}
                      </span>
                      <span className="text-[9px] text-[#9f8bc9] tabular-nums">
                        {ev.timestamp.slice(11, 19)}
                      </span>
                    </div>
                    <pre className="mt-1 overflow-x-auto text-[9.5px] leading-relaxed text-[#cdbcf0]">
                      {JSON.stringify(ev.properties, null, 2)}
                    </pre>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Default-Collapsed Bottom-Right Pill */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn-stone flex cursor-pointer items-center gap-2 px-3 py-1.5 font-mono text-[10px] font-bold tracking-[0.08em]"
      >
        <span aria-hidden="true">📊</span>
        <span>Live Telemetry</span>
        <span className="bg-[#0b0516] px-1.5 py-0.5 text-[#ff2d8f] tabular-nums">
          {events.length}
        </span>
        <span className="text-[#cdbcf0]">{open ? "▾" : "▴"}</span>
      </button>
    </aside>
  );
}
