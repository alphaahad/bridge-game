# BRIDGE

A 16-bit daily lateral-thinking browser game where players link two unrelated ideas in 1–3 words under a 25-second clock—judged and roasted live by **Gemini** (`gemini-3.5-flash-lite`, with deterministic local fallback).

## Live Links

- **Live Playable App:** [https://build-your-bridge.vercel.app](https://build-your-bridge.vercel.app)
- **Walkthrough Video (Loom):** [https://www.loom.com/share/6a4bb69ae39d44a585d97794795ef29b](https://www.loom.com/share/6a4bb69ae39d44a585d97794795ef29b)

## Reviewer Unlock Key

To explore all Pro features without running checkout:

1. Tap **`FREE`** (top-right) → **`Restore Pass`** on the Home screen.
2. Enter **`BRIDGE-8XPM`**.

This unlocks **Endless Rush**, all **6 Category Cartridges**, unblurred **100-Pt Genius Answers**, **Retry Round**, and **Host-Pays 1v1 Duels**.

> **Note:** `BRIDGE-8XPM` is an intentional client-side **demo reviewer key** for portfolio evaluation. In production, Vault Keys are minted server-side via Stripe webhooks.

## Key Features

- **Calm Arcade Landing Screen:** `Space Mono` Neon Arcade Purple aesthetic (`#0e0620` / `#ff2d8f` / `#3df0b0`) backed by pure code-generated inline SVG pixel art (`BridgeHeroScene`) with 6-hour sky rotation, 4 non-spoiler showcase pairs, and `prefers-reduced-motion` support.
- **14-Day Rotating Daily Schedule:** Deterministic UTC daily runs (`src/data/dailySchedule.ts`) with escalating difficulty (`1 → 5`) and strict separation from Home showcase pairs so the landing screen never spoils today's puzzle.
- **Fast Timed Gameplay & Deadpan Roasts:** 5 rounds × 25 seconds with full desktop `Enter`-key speedflow, Web Audio escalating synth beats (`src/lib/sound.ts`), server-side anti-cheese/prompt-injection checks, and live LLM scoring/roasts (`src/app/api/score/route.ts`).
- **Swipeable Verdict Flashcards & Category Cartridges:** Compact scroll-snap flashcard deck (`R1–R5` color-coded selector pills, fixed height, inline blurred Genius Answers & Retry hooks), 6 visually distinct Category Cartridges powered by a 500-concept bank (126K+ combinations), and a **9:16 Share Card PNG** exporter with live origin URL.
- **Host-Pays, Guest-Plays-Free 1v1 Ghost Duels:** URL-encoded multi-pair challenges (`1`, `3`, or `5` pairs via `?duel=`, zero WebSockets required). Pro hosts build and share links; guests play free with span-by-span ghost reveals and a pay-to-retaliate rematch hook.
- **Geo-PPP Paywall & Accountless Vault Restore:** Context-aware Option B pricing toggle (`US USD` / `IN INR`) and accountless 6-character Vault Key restore.
- **Collapsed-by-Default Live Telemetry Drawer:** Desktop bottom-right `Live Telemetry` pill (auto-opens with `?debug=1`) logging structured events, `latencyMs`, `source: "gemini" | "fallback"`, and QA preview controls (`Sky Slot`, `Home Pair`, `Prev/Next Day`).

## Tech Stack

- **Framework:** Next.js `16` (App Router, TypeScript), React `19`
- **Styling:** Tailwind CSS `4`, CSS variables, `Space Mono` / `Press Start 2P` / `JetBrains Mono` via `next/font/google`
- **AI Scoring:** Gemini API (`gemini-3.5-flash-lite`) via server-side Route Handler (`src/app/api/score/route.ts`) with rate limiting and deterministic fallback
- **Planned Production Stack:** Supabase (Vault Keys & leaderboards), Stripe Checkout/Billing (Geo-PPP), PostHog (event telemetry)
- **Hosting:** Vercel

## Local Development

```bash
git clone https://github.com/alphaahad/bridge-game.git
cd bridge-game
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY in .env.local (optional — falls back to deterministic scorer if unset)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

- `npm run dev` — Start local development server
- `npm run build` — Production build + TypeScript check
- `npm run lint` — ESLint check

## Environment Variables

See [`.env.example`](.env.example). Only `GEMINI_API_KEY` is required for live AI scoring in the current build (server-side only; never exposed to the browser).

## Note

This repository is published publicly for portfolio review and evaluation purposes.
