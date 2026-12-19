"use client";

import React, { useId } from "react";
import { SIGNAL_TIERS, type SignalTier } from "@/lib/signals";

export type BridgeState = "idle" | "evaluating" | "connected" | "broken";

export interface SignalBridgeProps {
  leftWord: string;
  rightWord: string;
  state: BridgeState;
  bridgeWord?: string;
  tier?: SignalTier;
  points?: number;
  compact?: boolean;
  className?: string;
}

interface BurstParticle {
  id: number;
  tx: string;
  ty: string;
  size: number;
  delay: string;
  shape: "dot" | "dash";
}

const BURST_PARTICLES: BurstParticle[] = [
  { id: 1, tx: "-74px", ty: "-36px", size: 4, delay: "0ms", shape: "dot" },
  { id: 2, tx: "-48px", ty: "-54px", size: 3, delay: "25ms", shape: "dash" },
  { id: 3, tx: "-18px", ty: "-62px", size: 4, delay: "10ms", shape: "dot" },
  { id: 4, tx: "22px", ty: "-60px", size: 3.5, delay: "20ms", shape: "dot" },
  { id: 5, tx: "52px", ty: "-50px", size: 4, delay: "5ms", shape: "dash" },
  { id: 6, tx: "76px", ty: "-30px", size: 3.5, delay: "30ms", shape: "dot" },
  { id: 7, tx: "-78px", ty: "26px", size: 3, delay: "15ms", shape: "dash" },
  { id: 8, tx: "-44px", ty: "48px", size: 4, delay: "35ms", shape: "dot" },
  { id: 9, tx: "0px", ty: "54px", size: 3.5, delay: "12ms", shape: "dot" },
  { id: 10, tx: "46px", ty: "46px", size: 4, delay: "22ms", shape: "dot" },
  { id: 11, tx: "78px", ty: "24px", size: 3, delay: "8ms", shape: "dash" },
  { id: 12, tx: "0px", ty: "-68px", size: 5, delay: "0ms", shape: "dot" },
];

export function SignalBridge({
  leftWord,
  rightWord,
  state,
  bridgeWord,
  tier = "DEEP_CUT",
  points,
  compact = false,
  className = "",
}: SignalBridgeProps) {
  const uid = useId().replace(/:/g, "");
  const tierConfig =
    state === "broken" ? SIGNAL_TIERS.BROKEN : SIGNAL_TIERS[tier];

  const activeColor =
    state === "connected"
      ? tierConfig.color
      : state === "broken"
        ? SIGNAL_TIERS.BROKEN.color
        : state === "evaluating"
          ? "#38BDF8"
          : "#8892A8";

  const showBurst =
    state === "connected" && (tier === "DEEP_CUT" || tier === "GENIUS");

  const displayPoints = points ?? tierConfig.points;
  const nodeBorderStyle =
    state === "connected"
      ? {
          borderColor: tierConfig.borderTint,
          boxShadow: `0 0 22px -6px ${tierConfig.glow}, inset 0 1px 0 rgba(244,246,250,0.06)`,
        }
      : state === "broken"
        ? {
            borderColor: SIGNAL_TIERS.BROKEN.borderTint,
            boxShadow: `0 0 24px -6px ${SIGNAL_TIERS.BROKEN.glow}, inset 0 1px 0 rgba(255,71,87,0.12)`,
          }
        : state === "evaluating"
          ? {
              borderColor: "rgba(56, 189, 248, 0.45)",
              boxShadow:
                "0 0 20px -8px rgba(56, 189, 248, 0.4), inset 0 1px 0 rgba(244,246,250,0.05)",
            }
          : undefined;

  return (
    <div
      className={`relative w-full select-none ${
        state === "broken" ? "animate-bridge-shake" : ""
      } ${className}`}
      data-bridge-state={state}
      data-bridge-tier={state === "connected" || state === "broken" ? tierConfig.tier : undefined}
    >
      {/* Top micro-telemetry strip */}
      <div className="mb-2 flex items-center justify-between px-0.5 font-mono text-[10px] tracking-[0.14em] text-[#8892A8] uppercase">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full transition-colors duration-200"
            style={{
              backgroundColor: activeColor,
              boxShadow:
                state !== "idle" ? `0 0 8px ${activeColor}` : "none",
            }}
          />
          NODE A
        </span>
        <span
          className="transition-colors duration-200"
          style={{
            color:
              state === "connected" || state === "broken"
                ? activeColor
                : state === "evaluating"
                  ? "#38BDF8"
                  : "#8892A8",
          }}
        >
          {state === "idle" && "SPAN // OPEN"}
          {state === "evaluating" && "SIGNAL // PROBING"}
          {state === "connected" &&
            `${tierConfig.label} • ${displayPoints} PTS`}
          {state === "broken" && "SPAN // BROKEN • 0 PTS"}
        </span>
        <span>NODE B</span>
      </div>

      {/* Hardware Bridge Assembly */}
      <div className="relative grid grid-cols-[minmax(0,1fr)_minmax(112px,1.25fr)_minmax(0,1fr)] items-center gap-0">
        {/* LEFT CONCEPT NODE */}
        <div
          className={`relative z-10 flex flex-col justify-center rounded-sm border border-[#252B3B] bg-[#141822] split-flap-line transition-all duration-300 ${
            compact ? "min-h-[64px] px-2.5 py-2.5" : "min-h-[76px] px-3 py-3 sm:min-h-[84px] sm:px-4"
          }`}
          style={nodeBorderStyle}
        >
          {/* Corner hardware registration ticks */}
          <span className="pointer-events-none absolute top-1 left-1 h-1.5 w-1.5 border-t border-l border-[#343D54]" />
          <span className="pointer-events-none absolute bottom-1 left-1 h-1.5 w-1.5 border-b border-l border-[#343D54]" />
          {/* Right attachment socket pin */}
          <span
            className="pointer-events-none absolute top-1/2 -right-[5px] h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-[#0B0D12] transition-colors duration-300"
            style={{
              backgroundColor: activeColor,
              boxShadow:
                state !== "idle" ? `0 0 10px ${activeColor}` : "none",
            }}
          />
          <span className="text-center font-sans text-sm font-bold leading-tight tracking-[0.04em] text-[#F4F6FA] uppercase sm:text-base break-words">
            {leftWord}
          </span>
        </div>

        {/* CENTER ANIMATED TRUSS / CABLE SPAN */}
        <div
          className={`relative flex items-center justify-center ${
            compact ? "h-[78px]" : "h-[92px] sm:h-[104px]"
          }`}
        >
          <svg
            viewBox="0 0 240 96"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <filter
                id={`glow-${uid}`}
                x="-30%"
                y="-60%"
                width="160%"
                height="220%"
              >
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <linearGradient
                id={`packet-grad-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                <stop offset="50%" stopColor="#00F59B" stopOpacity="1" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </linearGradient>

              <linearGradient
                id={`span-grad-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor={activeColor} stopOpacity="0.65" />
                <stop offset="50%" stopColor={activeColor} stopOpacity="1" />
                <stop
                  offset="100%"
                  stopColor={activeColor}
                  stopOpacity="0.65"
                />
              </linearGradient>
            </defs>

            {/* Left & Right anchor pylons */}
            <line
              x1="4"
              y1="26"
              x2="4"
              y2="70"
              stroke="#252B3B"
              strokeWidth="2"
            />
            <line
              x1="236"
              y1="26"
              x2="236"
              y2="70"
              stroke="#252B3B"
              strokeWidth="2"
            />

            {/* STATE 1: IDLE */}
            {state === "idle" && (
              <g className="animate-bridge-idle">
                {/* Subtle catenary suspension cables */}
                <path
                  d="M 4 28 Q 120 46 236 28"
                  fill="none"
                  stroke="#252B3B"
                  strokeWidth="1.25"
                />
                <path
                  d="M 4 68 Q 120 50 236 68"
                  fill="none"
                  stroke="#252B3B"
                  strokeWidth="1.25"
                />
                {/* Faint geometric truss diagonals */}
                <path
                  d="M 24 34 L 44 62 L 64 38 L 84 58 M 156 58 L 176 38 L 196 62 L 216 34"
                  fill="none"
                  stroke="#252B3B"
                  strokeWidth="1"
                  strokeOpacity="0.7"
                />
                {/* Primary dashed waiting span */}
                <line
                  x1="4"
                  y1="48"
                  x2="236"
                  y2="48"
                  stroke="#8892A8"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  className="animate-bridge-dash"
                />
              </g>
            )}

            {/* STATE 2: EVALUATING */}
            {state === "evaluating" && (
              <g>
                {/* Energized truss framework */}
                <path
                  d="M 4 28 Q 120 44 236 28"
                  fill="none"
                  stroke="#38BDF8"
                  strokeOpacity="0.35"
                  strokeWidth="1.25"
                />
                <path
                  d="M 4 68 Q 120 52 236 68"
                  fill="none"
                  stroke="#38BDF8"
                  strokeOpacity="0.35"
                  strokeWidth="1.25"
                />
                <path
                  d="M 20 33 L 40 63 L 60 37 L 80 59 L 100 41 L 120 55 L 140 41 L 160 59 L 180 37 L 200 63 L 220 33"
                  fill="none"
                  stroke="#38BDF8"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
                {/* Carrier rail */}
                <line
                  x1="4"
                  y1="48"
                  x2="236"
                  y2="48"
                  stroke="#252B3B"
                  strokeWidth="2.5"
                />
                {/* Fast zipping electric packet */}
                <g className="animate-bridge-packet">
                  <rect
                    x="92"
                    y="44"
                    width="56"
                    height="8"
                    rx="4"
                    fill={`url(#packet-grad-${uid})`}
                    filter={`url(#glow-${uid})`}
                  />
                  <circle cx="120" cy="48" r="3" fill="#F4F6FA" />
                </g>
              </g>
            )}

            {/* STATE 3: CONNECTED */}
            {state === "connected" && (
              <g>
                {/* Glowing suspension cables */}
                <path
                  d="M 4 28 Q 120 44 236 28"
                  fill="none"
                  stroke={activeColor}
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                <path
                  d="M 4 68 Q 120 52 236 68"
                  fill="none"
                  stroke={activeColor}
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                {/* Illuminated geometric truss */}
                <path
                  d="M 20 33 L 40 63 L 60 37 L 80 59 M 160 59 L 180 37 L 200 63 L 220 33"
                  fill="none"
                  stroke={activeColor}
                  strokeOpacity="0.38"
                  strokeWidth="1.15"
                />
                {/* Primary glowing solid span */}
                <line
                  x1="4"
                  y1="48"
                  x2="236"
                  y2="48"
                  stroke={`url(#span-grad-${uid})`}
                  strokeWidth="3.5"
                  filter={`url(#glow-${uid})`}
                  className="animate-bridge-beam"
                />
                {/* Crisp white-hot core line */}
                <line
                  x1="4"
                  y1="48"
                  x2="236"
                  y2="48"
                  stroke="#F4F6FA"
                  strokeOpacity="0.55"
                  strokeWidth="1"
                  className="animate-bridge-beam"
                />
              </g>
            )}

            {/* STATE 4: BROKEN */}
            {state === "broken" && (
              <g>
                {/* Left fractured half dropping downward */}
                <g className="animate-crack-left">
                  <path
                    d="M 4 28 Q 58 38 108 42"
                    fill="none"
                    stroke="#FF4757"
                    strokeOpacity="0.45"
                    strokeWidth="1.25"
                  />
                  <path
                    d="M 20 33 L 40 63 L 60 37 L 80 59 L 100 43"
                    fill="none"
                    stroke="#FF4757"
                    strokeOpacity="0.35"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M 4 48 L 106 48 L 112 43 L 108 53"
                    fill="none"
                    stroke="#FF4757"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={`url(#glow-${uid})`}
                  />
                </g>

                {/* Right fractured half dropping downward */}
                <g className="animate-crack-right">
                  <path
                    d="M 236 28 Q 182 38 132 42"
                    fill="none"
                    stroke="#FF4757"
                    strokeOpacity="0.45"
                    strokeWidth="1.25"
                  />
                  <path
                    d="M 220 33 L 200 63 L 180 37 L 160 59 L 140 43"
                    fill="none"
                    stroke="#FF4757"
                    strokeOpacity="0.35"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M 236 48 L 134 48 L 128 53 L 132 43"
                    fill="none"
                    stroke="#FF4757"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={`url(#glow-${uid})`}
                  />
                </g>

                {/* Center fracture spark bolt */}
                <path
                  d="M 118 33 L 123 44 L 116 49 L 124 63"
                  fill="none"
                  stroke="#FF4757"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter={`url(#glow-${uid})`}
                />
              </g>
            )}
          </svg>

          {/* PARTICLE BURST ON DEEP_CUT / GENIUS */}
          {showBurst && (
            <div
              key={`${bridgeWord ?? "burst"}-${tier}`}
              className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
              aria-hidden="true"
            >
              {BURST_PARTICLES.map((p) => (
                <span
                  key={p.id}
                  className="animate-particle-burst absolute rounded-full"
                  style={
                    {
                      "--tx": p.tx,
                      "--ty": p.ty,
                      width: p.shape === "dash" ? `${p.size * 2.2}px` : `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: tierConfig.color,
                      boxShadow: `0 0 8px ${tierConfig.color}`,
                      animationDelay: p.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {/* CENTER STAMP PILL OVERLAY */}
          {state === "connected" && bridgeWord && (
            <div
              key={`pill-${bridgeWord}-${tier}`}
              className="animate-pill-stamp pointer-events-none absolute z-20 max-w-[144px] sm:max-w-[176px]"
            >
              <div
                className="flex flex-col items-center rounded-sm border px-2.5 py-1 text-center backdrop-blur-md"
                style={{
                  backgroundColor: "#0B0D12",
                  borderColor: tierConfig.color,
                  boxShadow: `0 0 22px -4px ${tierConfig.glow}, inset 0 0 12px ${tierConfig.bgTint}`,
                }}
              >
                <span
                  className="font-mono text-[11px] font-bold leading-tight tracking-[0.08em] uppercase sm:text-xs"
                  style={{ color: tierConfig.color }}
                >
                  {bridgeWord}
                </span>
              </div>
            </div>
          )}

          {state === "evaluating" && (
            <div className="pointer-events-none absolute z-20 rounded-sm border border-[#38BDF8]/40 bg-[#0B0D12]/90 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#38BDF8] uppercase">
              SYNCING
            </div>
          )}

          {state === "broken" && (
            <div
              key={`broken-${bridgeWord ?? "snap"}`}
              className="animate-pill-stamp pointer-events-none absolute z-20 rounded-sm border border-[#FF4757] bg-[#0B0D12]/95 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#FF4757] uppercase shadow-[0_0_18px_rgba(255,71,87,0.45)]"
            >
              {bridgeWord ? `${bridgeWord} ✕` : "NO LINK"}
            </div>
          )}
        </div>

        {/* RIGHT CONCEPT NODE */}
        <div
          className={`relative z-10 flex flex-col justify-center rounded-sm border border-[#252B3B] bg-[#141822] split-flap-line transition-all duration-300 ${
            compact ? "min-h-[64px] px-2.5 py-2.5" : "min-h-[76px] px-3 py-3 sm:min-h-[84px] sm:px-4"
          }`}
          style={nodeBorderStyle}
        >
          {/* Corner hardware registration ticks */}
          <span className="pointer-events-none absolute top-1 right-1 h-1.5 w-1.5 border-t border-r border-[#343D54]" />
          <span className="pointer-events-none absolute right-1 bottom-1 h-1.5 w-1.5 border-r border-b border-[#343D54]" />
          {/* Left attachment socket pin */}
          <span
            className="pointer-events-none absolute top-1/2 -left-[5px] h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-[#0B0D12] transition-colors duration-300"
            style={{
              backgroundColor: activeColor,
              boxShadow:
                state !== "idle" ? `0 0 10px ${activeColor}` : "none",
            }}
          />
          <span className="text-center font-sans text-sm font-bold leading-tight tracking-[0.04em] text-[#F4F6FA] uppercase sm:text-base break-words">
            {rightWord}
          </span>
        </div>
      </div>
    </div>
  );
}
