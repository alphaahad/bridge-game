"use client";

import React, { useId } from "react";
import { SIGNAL_TIERS, type SignalTier } from "@/lib/signals";

export type BridgeState = "idle" | "evaluating" | "connected" | "broken";

export interface SignalBridgeProps {
  leftWord: string;
  rightWord: string;
  state: BridgeState;
  bridgeWord?: string;
  idlePrompt?: string;
  tier?: SignalTier;
  points?: number;
  compact?: boolean;
  className?: string;
  onClick?: () => void;
}

interface PixelSpark {
  id: number;
  tx: string;
  ty: string;
  size: number;
  delay: string;
}

const PIXEL_SPARKS: PixelSpark[] = [
  { id: 1, tx: "-76px", ty: "-38px", size: 6, delay: "0ms" },
  { id: 2, tx: "-48px", ty: "-56px", size: 5, delay: "25ms" },
  { id: 3, tx: "-16px", ty: "-64px", size: 6, delay: "10ms" },
  { id: 4, tx: "20px", ty: "-62px", size: 5, delay: "20ms" },
  { id: 5, tx: "54px", ty: "-50px", size: 6, delay: "5ms" },
  { id: 6, tx: "78px", ty: "-30px", size: 5, delay: "30ms" },
  { id: 7, tx: "-78px", ty: "28px", size: 5, delay: "15ms" },
  { id: 8, tx: "-44px", ty: "50px", size: 6, delay: "35ms" },
  { id: 9, tx: "0px", ty: "56px", size: 5, delay: "12ms" },
  { id: 10, tx: "46px", ty: "48px", size: 6, delay: "22ms" },
  { id: 11, tx: "78px", ty: "26px", size: 5, delay: "8ms" },
  { id: 12, tx: "0px", ty: "-70px", size: 7, delay: "0ms" },
];

const SHATTER_DEBRIS = [
  { id: 1, x: 106, y: 46, dx: "-18px", dy: "42px", delay: "0ms" },
  { id: 2, x: 116, y: 48, dx: "-6px", dy: "52px", delay: "30ms" },
  { id: 3, x: 124, y: 46, dx: "12px", dy: "48px", delay: "15ms" },
  { id: 4, x: 132, y: 50, dx: "22px", dy: "38px", delay: "40ms" },
  { id: 5, x: 112, y: 38, dx: "-12px", dy: "34px", delay: "20ms" },
  { id: 6, x: 126, y: 38, dx: "16px", dy: "36px", delay: "10ms" },
];

// Stair-stepped 16-bit pixel cable coordinates (left half & right half)
const LEFT_CABLE_PIXELS = [
  { x: 16, y: 22 },
  { x: 24, y: 26 },
  { x: 32, y: 30 },
  { x: 40, y: 32 },
  { x: 48, y: 36 },
  { x: 56, y: 38 },
  { x: 64, y: 40 },
  { x: 72, y: 42 },
  { x: 80, y: 42 },
  { x: 88, y: 44 },
  { x: 96, y: 44 },
  { x: 104, y: 46 },
];

const RIGHT_CABLE_PIXELS = [
  { x: 216, y: 22 },
  { x: 208, y: 26 },
  { x: 200, y: 30 },
  { x: 192, y: 32 },
  { x: 184, y: 36 },
  { x: 176, y: 38 },
  { x: 168, y: 40 },
  { x: 160, y: 42 },
  { x: 152, y: 42 },
  { x: 144, y: 44 },
  { x: 136, y: 44 },
  { x: 128, y: 46 },
];

function getConceptTextSize(word: string): string {
  const longestToken = word
    .trim()
    .split(/\s+/)
    .reduce((max, t) => Math.max(max, t.length), 0);
  if (longestToken >= 13) return "text-[10px] tracking-tight sm:text-xs";
  if (longestToken >= 10) return "text-[11px] tracking-tight sm:text-sm";
  if (longestToken >= 8) return "text-xs tracking-[0.01em] sm:text-sm";
  return "text-sm tracking-[0.03em] sm:text-base";
}

export function SignalBridge({
  leftWord,
  rightWord,
  state,
  bridgeWord,
  idlePrompt,
  tier = "DEEP_CUT",
  points,
  compact = false,
  className = "",
  onClick,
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
          ? "#00F0FF"
          : "var(--theme-accent)";

  const showBurst =
    state === "connected" && (tier === "DEEP_CUT" || tier === "GENIUS");
  const displayPoints = points ?? tierConfig.points;

  const nodeBorderStyle: React.CSSProperties =
    state === "connected"
      ? {
          borderColor: tierConfig.color,
          boxShadow: `0 0 22px -6px ${tierConfig.glow}, 0 4px 0 rgba(0,0,0,0.65)`,
        }
      : state === "broken"
        ? {
            borderColor: SIGNAL_TIERS.BROKEN.color,
            boxShadow: `0 0 24px -6px ${SIGNAL_TIERS.BROKEN.glow}, 0 4px 0 rgba(0,0,0,0.65)`,
          }
        : state === "evaluating"
          ? {
              borderColor: "#00F0FF",
              boxShadow:
                "0 0 18px -6px rgba(0, 240, 255, 0.45), 0 4px 0 rgba(0,0,0,0.65)",
            }
          : {
              borderColor: "var(--theme-border)",
              boxShadow: "0 4px 0 rgba(0,0,0,0.6)",
            };

  return (
    <div
      onClick={onClick}
      className={`relative w-full select-none ${
        onClick ? "cursor-pointer" : ""
      } ${state === "broken" ? "animate-bridge-shake" : ""} ${className}`}
      data-bridge-state={state}
      data-bridge-tier={
        state === "connected" || state === "broken" ? tierConfig.tier : undefined
      }
    >
      {/* Top 16-bit Arcade Status Telemetry */}
      <div className="mb-2 flex items-center justify-between px-0.5 font-pixel text-[8px] tracking-[0.08em] text-[#9BB0A8] uppercase sm:text-[9px]">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-2 transition-colors duration-200"
            style={{
              backgroundColor: activeColor,
              boxShadow: state !== "idle" ? `0 0 8px ${activeColor}` : "none",
            }}
          />
          P1
        </span>
        <span
          className="transition-colors duration-200"
          style={{
            color:
              state === "connected" || state === "broken"
                ? activeColor
                : state === "evaluating"
                  ? "#00F0FF"
                  : "var(--theme-accent)",
          }}
        >
          {state === "idle" && "BRIDGE OPEN"}
          {state === "evaluating" && "SCANNING..."}
          {state === "connected" && `${tierConfig.label} +${displayPoints}`}
          {state === "broken" && "SHATTERED 0 PTS"}
        </span>
        <span>P2</span>
      </div>

      {/* 16-Bit Pixel Bridge Assembly */}
      <div className="relative grid grid-cols-[minmax(0,1.12fr)_minmax(96px,1.08fr)_minmax(0,1.12fr)] items-center gap-0">
        {/* LEFT PIXEL CONCEPT BLOCK */}
        <div
          className={`relative z-10 flex flex-col justify-center border-2 bg-[#081210]/90 transition-all duration-300 ${
            compact
              ? "min-h-[60px] px-2 py-2"
              : "min-h-[72px] px-2.5 py-2.5 sm:min-h-[82px] sm:px-3.5"
          }`}
          style={nodeBorderStyle}
        >
          {/* Stepped 16-bit corner pixel rivets */}
          <span className="pointer-events-none absolute top-1 left-1 h-1.5 w-1.5 bg-white/20" />
          <span className="pointer-events-none absolute bottom-1 left-1 h-1.5 w-1.5 bg-white/20" />
          {/* Right pixel anchor socket */}
          <span
            className="pointer-events-none absolute top-1/2 -right-[6px] h-3 w-3 -translate-y-1/2 border-2 border-[#081210] transition-colors duration-300"
            style={{
              backgroundColor: activeColor,
              boxShadow: state !== "idle" ? `0 0 10px ${activeColor}` : "none",
            }}
          />
          <span
            className={`break-normal text-center font-mono font-bold leading-tight text-[#F4F6FA] uppercase ${getConceptTextSize(leftWord)}`}
          >
            {leftWord}
          </span>
        </div>

        {/* CENTER 16-BIT PIXEL-ART SUSPENSION BRIDGE SVG */}
        <div
          className={`relative flex items-center justify-center ${
            compact ? "h-[78px]" : "h-[92px] sm:h-[104px]"
          }`}
        >
          <svg
            viewBox="0 0 240 96"
            className="h-full w-full overflow-visible"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <defs>
              <filter
                id={`px-glow-${uid}`}
                x="-30%"
                y="-60%"
                width="160%"
                height="220%"
              >
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Left & Right 16-Bit Pixel Suspension Towers */}
            <g>
              {/* Left Tower */}
              <rect x="4" y="14" width="12" height="64" fill="#1E2B2A" />
              <rect x="6" y="14" width="8" height="64" fill="#2E4442" />
              <rect x="2" y="10" width="16" height="6" fill="#3F5E5A" />
              <rect
                x="8"
                y="6"
                width="4"
                height="4"
                fill={activeColor}
                filter={`url(#px-glow-${uid})`}
              />

              {/* Right Tower */}
              <rect x="224" y="14" width="12" height="64" fill="#1E2B2A" />
              <rect x="226" y="14" width="8" height="64" fill="#2E4442" />
              <rect x="222" y="10" width="16" height="6" fill="#3F5E5A" />
              <rect
                x="228"
                y="6"
                width="4"
                height="4"
                fill={activeColor}
                filter={`url(#px-glow-${uid})`}
              />
            </g>

            {/* STATE 1: IDLE (Blinking dashed pixel bricks) */}
            {state === "idle" && (
              <g className="animate-bridge-idle">
                {LEFT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`lc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#4A6B62"
                    fillOpacity="0.65"
                  />
                ))}
                {RIGHT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`rc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#4A6B62"
                    fillOpacity="0.65"
                  />
                ))}
                {/* Dashed pixel deck */}
                <line
                  x1="16"
                  y1="52"
                  x2="224"
                  y2="52"
                  stroke="var(--theme-accent)"
                  strokeWidth="6"
                  strokeDasharray="10 8"
                  className="animate-bridge-dash"
                />
              </g>
            )}

            {/* STATE 2: EVALUATING (Zipping 16-bit cyber pixel energy bolt) */}
            {state === "evaluating" && (
              <g>
                {LEFT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`elc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#00F0FF"
                    fillOpacity="0.45"
                  />
                ))}
                {RIGHT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`erc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#00F0FF"
                    fillOpacity="0.45"
                  />
                ))}
                {/* Dark pixel rail */}
                <rect x="16" y="49" width="208" height="6" fill="#112228" />
                {/* Fast zipping pixel light bolt */}
                <g className="animate-bridge-packet">
                  <rect
                    x="94"
                    y="47"
                    width="52"
                    height="10"
                    fill="#00F0FF"
                    filter={`url(#px-glow-${uid})`}
                  />
                  <rect x="108" y="49" width="24" height="6" fill="#FFFFFF" />
                </g>
              </g>
            )}

            {/* STATE 3: CONNECTED (Glowing 16-bit Pixel Suspension Bridge) */}
            {state === "connected" && (
              <g>
                {/* Vertical pixel suspender rods */}
                {[36, 60, 84, 156, 180, 204].map((x) => (
                  <rect
                    key={`rod-${x}`}
                    x={x}
                    y="32"
                    width="2"
                    height="18"
                    fill={activeColor}
                    fillOpacity="0.4"
                  />
                ))}
                {/* Glowing stepped pixel cables */}
                {LEFT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`clc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="8"
                    height="4"
                    fill={activeColor}
                    fillOpacity="0.85"
                  />
                ))}
                {RIGHT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`crc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="8"
                    height="4"
                    fill={activeColor}
                    fillOpacity="0.85"
                  />
                ))}
                {/* Main glowing pixel brick deck */}
                <rect
                  x="16"
                  y="48"
                  width="208"
                  height="8"
                  fill={activeColor}
                  filter={`url(#px-glow-${uid})`}
                />
                {/* Pixel brick highlight joints */}
                <rect
                  x="16"
                  y="48"
                  width="208"
                  height="2"
                  fill="#FFFFFF"
                  fillOpacity="0.65"
                />
                {[32, 52, 72, 92, 148, 168, 188, 208].map((x) => (
                  <rect
                    key={`jt-${x}`}
                    x={x}
                    y="50"
                    width="2"
                    height="6"
                    fill="#081210"
                    fillOpacity="0.45"
                  />
                ))}
              </g>
            )}

            {/* STATE 4: BROKEN (Shattering & Falling 16-Bit Pixel Chunks) */}
            {state === "broken" && (
              <g>
                {/* Left fractured pixel deck dropping */}
                <g className="animate-crack-left">
                  {LEFT_CABLE_PIXELS.slice(0, 9).map((p, idx) => (
                    <rect
                      key={`blc-${idx}`}
                      x={p.x}
                      y={p.y}
                      width="7"
                      height="3"
                      fill="#FF4757"
                      fillOpacity="0.65"
                    />
                  ))}
                  <rect
                    x="16"
                    y="48"
                    width="84"
                    height="8"
                    fill="#FF4757"
                    filter={`url(#px-glow-${uid})`}
                  />
                  <rect x="96" y="44" width="8" height="6" fill="#FF4757" />
                  <rect x="92" y="54" width="8" height="6" fill="#FF4757" />
                </g>

                {/* Right fractured pixel deck dropping */}
                <g className="animate-crack-right">
                  {RIGHT_CABLE_PIXELS.slice(0, 9).map((p, idx) => (
                    <rect
                      key={`brc-${idx}`}
                      x={p.x}
                      y={p.y}
                      width="7"
                      height="3"
                      fill="#FF4757"
                      fillOpacity="0.65"
                    />
                  ))}
                  <rect
                    x="140"
                    y="48"
                    width="84"
                    height="8"
                    fill="#FF4757"
                    filter={`url(#px-glow-${uid})`}
                  />
                  <rect x="136" y="44" width="8" height="6" fill="#FF4757" />
                  <rect x="140" y="54" width="8" height="6" fill="#FF4757" />
                </g>

                {/* Shattering pixel debris blocks falling */}
                {SHATTER_DEBRIS.map((d) => (
                  <rect
                    key={d.id}
                    x={d.x}
                    y={d.y}
                    width="6"
                    height="6"
                    fill="#FF4757"
                    className="animate-pixel-debris"
                    style={
                      {
                        "--dx": d.dx,
                        "--dy": d.dy,
                        animationDelay: d.delay,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </g>
            )}
          </svg>

          {/* 16-BIT SQUARE PIXEL SPARK BURST ON DEEP_CUT / GENIUS */}
          {showBurst && (
            <div
              key={`${bridgeWord ?? "burst"}-${tier}`}
              className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
              aria-hidden="true"
            >
              {PIXEL_SPARKS.map((p) => (
                <span
                  key={p.id}
                  className="animate-particle-burst absolute"
                  style={
                    {
                      "--tx": p.tx,
                      "--ty": p.ty,
                      width: `${p.size}px`,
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

          {/* CENTER 16-BIT IDLE PROMPT (e.g. [ TYPE YOUR LINK ] on Warm-Up) */}
          {state === "idle" && idlePrompt && (
            <div className="animate-bridge-idle pointer-events-none absolute z-20 border-2 border-[#F4C95D] bg-[#081210]/95 px-2 py-1 font-pixel text-[7px] text-[#F4C95D] uppercase shadow-[0_3px_0_rgba(0,0,0,0.85)] sm:text-[8px]">
              {idlePrompt}
            </div>
          )}

          {/* CENTER 16-BIT STAMPED BRIDGE WORD PILL */}
          {state === "connected" && bridgeWord && (
            <div
              key={`pill-${bridgeWord}-${tier}`}
              className="animate-pill-stamp pointer-events-none absolute z-20 max-w-[148px] sm:max-w-[184px]"
            >
              <div
                className="flex flex-col items-center border-2 px-2.5 py-1 text-center"
                style={{
                  backgroundColor: "#081210",
                  borderColor: tierConfig.color,
                  boxShadow: `0 0 22px -4px ${tierConfig.glow}, 0 3px 0 rgba(0,0,0,0.8)`,
                }}
              >
                <span
                  className="font-mono text-[11px] font-bold leading-tight tracking-[0.06em] uppercase sm:text-xs"
                  style={{ color: tierConfig.color }}
                >
                  {bridgeWord}
                </span>
              </div>
            </div>
          )}

          {state === "evaluating" && (
            <div className="pointer-events-none absolute z-20 border-2 border-[#00F0FF] bg-[#081210] px-2 py-0.5 font-pixel text-[8px] text-[#00F0FF] uppercase shadow-[0_3px_0_rgba(0,0,0,0.8)]">
              SYNC
            </div>
          )}

          {state === "broken" && (
            <div
              key={`broken-${bridgeWord ?? "snap"}`}
              className="animate-pill-stamp pointer-events-none absolute z-20 border-2 border-[#FF4757] bg-[#081210] px-2.5 py-1 font-pixel text-[8px] text-[#FF4757] uppercase shadow-[0_3px_0_rgba(0,0,0,0.85)]"
            >
              {bridgeWord ? `${bridgeWord} ✕` : "SNAP!"}
            </div>
          )}
        </div>

        {/* RIGHT PIXEL CONCEPT BLOCK */}
        <div
          className={`relative z-10 flex flex-col justify-center border-2 bg-[#081210]/90 transition-all duration-300 ${
            compact
              ? "min-h-[60px] px-2 py-2"
              : "min-h-[72px] px-2.5 py-2.5 sm:min-h-[82px] sm:px-3.5"
          }`}
          style={nodeBorderStyle}
        >
          {/* Stepped 16-bit corner pixel rivets */}
          <span className="pointer-events-none absolute top-1 right-1 h-1.5 w-1.5 bg-white/20" />
          <span className="pointer-events-none absolute right-1 bottom-1 h-1.5 w-1.5 bg-white/20" />
          {/* Left pixel anchor socket */}
          <span
            className="pointer-events-none absolute top-1/2 -left-[6px] h-3 w-3 -translate-y-1/2 border-2 border-[#081210] transition-colors duration-300"
            style={{
              backgroundColor: activeColor,
              boxShadow: state !== "idle" ? `0 0 10px ${activeColor}` : "none",
            }}
          />
          <span
            className={`break-normal text-center font-mono font-bold leading-tight text-[#F4F6FA] uppercase ${getConceptTextSize(rightWord)}`}
          >
            {rightWord}
          </span>
        </div>
      </div>
    </div>
  );
}
