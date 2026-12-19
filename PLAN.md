# BRIDGE — Implementation Plan

**BRIDGE** is a fast-paced, 5-round lateral-thinking daily browser game. Players connect two seemingly unrelated concepts in **1–3 words**; deeper, more unexpected conceptual links score higher on a 6-tier Signal Scale (0–100 pts per span, 500 pts max).

---

## Design System — "Swiss Signal Board"
Inspired by Teenage Engineering hardware and split-flap transit displays:
- **Surfaces:** Obsidian canvas (`#0B0D12`) with subtle dot-matrix grid overlay; Carbon hardware cards (`#141822`) with sharp `1px solid #252B3B` borders.
- **Typography:** `Space Grotesk` (500, 700) for concept headers & primary UI; `JetBrains Mono` (400, 600, 700) for timers, telemetry, scores, and tier stamps.
- **Signal Tiers:**
  | Tier | Score | Hex | Visual Behavior |
  | :--- | ---: | :--- | :--- |
  | `BROKEN` | 0 | `#FF4757` | Center crack + drop + 180ms horizontal shake |
  | `SURFACE` | 15 | `#94A3B8` | Muted steel solid span |
  | `SOLID` | 40 | `#38BDF8` | Signal cyan solid span |
  | `SHARP` | 70 | `#A855F7` | Ultraviolet glowing span |
  | `DEEP_CUT` | 90 | `#FFB800` | Amber-gold glow + particle burst |
  | `GENIUS` | 100 | `#00F59B` | Electric emerald glow + high-energy particle burst |
- **Mobile Ergonomics:** Locked viewport (`maximum-scale=1, user-scalable=no`), minimum `16px` (`text-base`) inputs to prevent iOS Safari focus zoom, and active play UI anchored inside the **upper 55% of the viewport** so nodes, bridge, input, and timer stay fully visible above virtual keyboards.

---

## Phased Architecture

### Phase 1 — Foundation, Visual Craft & Zero-Login Splash (Current)
1. **Design Tokens & Shell (`src/app/layout.tsx`, `src/app/globals.css`):** Load Google fonts, define CSS variables & tier constants, dot-matrix canvas, hardware card surfaces, and keyframe animations (`shake-180`, packet sweep, crack drop, particle burst).
2. **Signal Constants & Types (`src/lib/signals.ts`):** Canonical `SignalTier` union, color/score/label metadata, and helper utilities.
3. **Curated Pair Catalog (`src/data/pairs.ts`):** 25 high-signal lateral pairs — 1 Daily Run (5 escalating spans) + 4 locked themed archive packs (`TECH & STARTUPS`, `POP CULTURE`, `SCIENCE & HISTORY`, `UNHINGED CHAOS`), each with `sampleGeniusAnswer` and `sampleGeniusWhy`.
4. **Signature Component (`src/components/SignalBridge.tsx`):** Crisp hardware-styled animated SVG bridge with 4 states (`idle`, `evaluating`, `connected`, `broken`), center word stamp pill, glowing tier beam, crack animation, and `DEEP_CUT` / `GENIUS` particle burst.
5. **Screen 1 — Zero-Login Splash & App Shell (`src/app/page.tsx`, `src/components/AppHeader.tsx`, `src/components/SplashScreen.tsx`):**
   - Header: `BRIDGE` monospace wordmark + live signal dot, daily streak badge, Sound toggle, Fullscreen toggle (with iOS "Add to Home Screen" toast).
   - Challenge Banner: Parses `?challenge=name&score=pts&pack=id` into a sharp gold `"BEAT [NAME]'S [SCORE]/500 RUN"` telemetry strip.
   - Live Animated Hero: Cycles `BANANA ──[ RADIATION ]── NASA • 90 PTS` through `idle → evaluating → connected` so first-time players grasp the game in 3 seconds.
   - Primary CTA (`START TODAY'S 5 SPANS`) + `Restore Pass` action + compact Pack Drawer preview and upper-55% keyboard-safe active-play stage preview.

### Phase 2 — Core Gameplay & Semantic Grading
- 5-round interactive play loop with countdown timer, word-count validator (1–3 words), and keyboard-safe upper-55% layout.
- `/api/grade` server route calibrated with each pair's `sampleGeniusAnswer` & `sampleGeniusWhy`, returning tier, score, and punchy 1-line judge rationale.
- Synthesized Web Audio API mechanical split-flap clicks, signal lock chimes, and snap sound effects.
- LocalStorage streak, daily lock, and run history persistence.

### Phase 3 — Results Telemetry, Viral Challenges & Archive Pass
- End-of-run split-flap scorecard with blurred **100-Pt Genius Answer** unlock cards.
- One-tap shareable signal-bar grid + `?challenge=&score=&pack=` URL generator.
- Archive Pass unlock & restore flow for the 4 themed decks.
