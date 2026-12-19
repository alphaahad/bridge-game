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
  if (longestToken >= 13) return "text-[9.5px] tracking-tighter sm:text-xs lg:text-sm";
  if (longestToken >= 10) return "text-[10.5px] tracking-tight sm:text-sm lg:text-base";
  if (longestToken >= 8) return "text-xs tracking-[0.01em] sm:text-sm lg:text-base";
  return "text-sm tracking-[0.02em] sm:text-base lg:text-lg";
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
          ? "#FF2E93"
          : "#9B87BC";

  const showBurst =
    state === "connected" && (tier === "DEEP_CUT" || tier === "GENIUS");
  const displayPoints = points ?? tierConfig.points;

  const nodeBorderStyle: React.CSSProperties =
    state === "connected"
      ? {
          borderColor: tierConfig.color,
          boxShadow: `0 0 18px -6px ${tierConfig.glow}`,
        }
      : state === "broken"
        ? {
            borderColor: SIGNAL_TIERS.BROKEN.color,
            boxShadow: `0 0 18px -6px ${SIGNAL_TIERS.BROKEN.glow}`,
          }
        : state === "evaluating"
          ? {
              borderColor: "#6A32AD",
            }
          : {
              borderColor: "#3D1A69",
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
      {/* Top Console Status Strip */}
      <div className="mb-2 flex items-center justify-between px-0.5 font-pixel text-[8px] tracking-[0.08em] text-[#9B87BC] uppercase sm:text-[9px]">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 transition-colors duration-200"
            style={{
              backgroundColor: activeColor,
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
                  ? "#FF2E93"
                  : "#C4B5DC",
          }}
        >
          {state === "idle" && "BRIDGE OPEN"}
          {state === "evaluating" && "SCANNING..."}
          {state === "connected" && `${tierConfig.label} +${displayPoints}`}
          {state === "broken" && "SHATTERED 0 PTS"}
        </span>
        <span>P2</span>
      </div>

      {/* 16-Bit Pixel Bridge Assembly (360px-safe grid proportions) */}
      <div className="relative grid grid-cols-[minmax(0,1.16fr)_minmax(84px,1fr)_minmax(0,1.16fr)] items-center gap-0">
        {/* LEFT PIXEL CONCEPT BLOCK */}
        <div
          className={`relative z-10 flex flex-col justify-center border bg-[#130722] transition-all duration-300 ${
            compact
              ? "min-h-[58px] px-1.5 py-2 sm:px-2.5 lg:min-h-[82px] lg:px-4 lg:py-3"
              : "min-h-[70px] px-2 py-2.5 sm:min-h-[80px] sm:px-3.5 lg:min-h-[96px] lg:px-5 lg:py-4"
          }`}
          style={nodeBorderStyle}
        >
          {/* Subtle corner rivets */}
          <span className="pointer-events-none absolute top-1 left-1 h-1 w-1 bg-[#4D2480]" />
          <span className="pointer-events-none absolute bottom-1 left-1 h-1 w-1 bg-[#4D2480]" />
          {/* Right pixel anchor socket */}
          <span
            className="pointer-events-none absolute top-1/2 -right-[5px] h-2.5 w-2.5 -translate-y-1/2 border border-[#1A0B2E] transition-colors duration-300"
            style={{
              backgroundColor: activeColor,
            }}
          />
          <span
            className={`break-normal text-center font-mono font-bold leading-tight text-[#F8F5FF] uppercase ${getConceptTextSize(leftWord)}`}
          >
            {leftWord}
          </span>
        </div>

        {/* CENTER 16-BIT PIXEL-ART SUSPENSION BRIDGE SVG */}
        <div
          className={`relative flex items-center justify-center ${
            compact ? "h-[78px] lg:h-[98px]" : "h-[92px] sm:h-[104px] lg:h-[118px]"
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
                <feGaussianBlur stdDeviation="1.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Left & Right 16-Bit Pixel Suspension Towers */}
            <g>
              {/* Left Tower */}
              <rect x="4" y="14" width="12" height="64" fill="#2B124C" />
              <rect x="6" y="14" width="8" height="64" fill="#4D2480" />
              <rect x="2" y="10" width="16" height="6" fill="#6A32AD" />
              <rect x="8" y="6" width="4" height="4" fill={activeColor} />

              {/* Right Tower */}
              <rect x="224" y="14" width="12" height="64" fill="#2B124C" />
              <rect x="226" y="14" width="8" height="64" fill="#4D2480" />
              <rect x="222" y="10" width="16" height="6" fill="#6A32AD" />
              <rect x="228" y="6" width="4" height="4" fill={activeColor} />
            </g>

            {/* STATE 1: IDLE (Subtle dashed pixel bricks) */}
            {state === "idle" && (
              <g className="animate-bridge-idle">
                {LEFT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`lc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#6A32AD"
                    fillOpacity="0.6"
                  />
                ))}
                {RIGHT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`rc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#6A32AD"
                    fillOpacity="0.6"
                  />
                ))}
                {/* Dashed pixel deck */}
                <line
                  x1="16"
                  y1="52"
                  x2="224"
                  y2="52"
                  stroke="#9B87BC"
                  strokeWidth="5"
                  strokeDasharray="10 8"
                  className="animate-bridge-dash"
                />
              </g>
            )}

            {/* STATE 2: EVALUATING (Zipping Matte Brass energy bolt) */}
            {state === "evaluating" && (
              <g>
                {LEFT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`elc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#FF2E93"
                    fillOpacity="0.4"
                  />
                ))}
                {RIGHT_CABLE_PIXELS.map((p, idx) => (
                  <rect
                    key={`erc-${idx}`}
                    x={p.x}
                    y={p.y}
                    width="6"
                    height="3"
                    fill="#FF2E93"
                    fillOpacity="0.4"
                  />
                ))}
                <rect x="16" y="49" width="208" height="6" fill="#130722" />
                <g className="animate-bridge-packet">
                  <rect
                    x="94"
                    y="47"
                    width="52"
                    height="10"
                    fill="#FF2E93"
                    filter={`url(#px-glow-${uid})`}
                  />
                  <rect x="108" y="49" width="24" height="6" fill="#F8F5FF" />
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

          {/* CENTER 16-BIT IDLE PROMPT (single-line, zero wrap at 360px) */}
          {state === "idle" && idlePrompt && (
            <div className="animate-bridge-idle pointer-events-none absolute z-30 whitespace-nowrap border border-[#6A32AD] bg-[#1A0B2E] px-2 py-1 font-pixel text-[7px] text-[#FF2E93] uppercase sm:text-[8px]">
              {idlePrompt}
            </div>
          )}

          {/* CENTER 16-BIT STAMPED BRIDGE WORD PILL (crisp z-30 above cables) */}
          {state === "connected" && bridgeWord && (
            <div
              key={`pill-${bridgeWord}-${tier}`}
              className="animate-pill-stamp pointer-events-none absolute z-30 max-w-[144px] sm:max-w-[184px]"
            >
              <div
                className="flex flex-col items-center border bg-[#1A0B2E] px-2.5 py-1 text-center"
                style={{
                  borderColor: tierConfig.badgeBorderColor,
                  boxShadow: "0 2px 6px rgba(0,0,0,0.85)",
                }}
              >
                <span
                  className="font-mono text-[11px] font-bold leading-tight tracking-[0.04em] uppercase sm:text-xs"
                  style={{ color: tierConfig.badgeTextColor }}
                >
                  {bridgeWord}
                </span>
              </div>
            </div>
          )}

          {state === "evaluating" && (
            <div className="pointer-events-none absolute z-20 border border-[#6A32AD] bg-[#1A0B2E] px-2 py-0.5 font-pixel text-[8px] text-[#FF2E93] uppercase">
              SYNC
            </div>
          )}

          {state === "broken" && (
            <div
              key={`broken-${bridgeWord ?? "snap"}`}
              className="animate-pill-stamp pointer-events-none absolute z-20 border border-[#FF4757] bg-[#1A0B2E] px-2.5 py-1 font-pixel text-[8px] text-[#FF4757] uppercase"
            >
              {bridgeWord ? `${bridgeWord} ✕` : "SNAP!"}
            </div>
          )}
        </div>

        {/* RIGHT PIXEL CONCEPT BLOCK */}
        <div
          className={`relative z-10 flex flex-col justify-center border bg-[#130722] transition-all duration-300 ${
            compact
              ? "min-h-[58px] px-1.5 py-2 sm:px-2.5 lg:min-h-[82px] lg:px-4 lg:py-3"
              : "min-h-[70px] px-2 py-2.5 sm:min-h-[80px] sm:px-3.5 lg:min-h-[96px] lg:px-5 lg:py-4"
          }`}
          style={nodeBorderStyle}
        >
          {/* Subtle corner rivets */}
          <span className="pointer-events-none absolute top-1 right-1 h-1 w-1 bg-[#4D2480]" />
          <span className="pointer-events-none absolute right-1 bottom-1 h-1 w-1 bg-[#4D2480]" />
          {/* Left pixel anchor socket */}
          <span
            className="pointer-events-none absolute top-1/2 -left-[5px] h-2.5 w-2.5 -translate-y-1/2 border border-[#1A0B2E] transition-colors duration-300"
            style={{
              backgroundColor: activeColor,
            }}
          />
          <span
            className={`break-normal text-center font-mono font-bold leading-tight text-[#F8F5FF] uppercase ${getConceptTextSize(rightWord)}`}
          >
            {rightWord}
          </span>
        </div>
      </div>
    </div>
  );
}
