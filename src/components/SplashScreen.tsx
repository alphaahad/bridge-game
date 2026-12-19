"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { WarmupScreen } from "@/components/WarmupScreen";
import {
  ActivePlayStage,
  type PlayMode,
  type RoundResult,
} from "@/components/ActivePlayStage";
import { RunVerdictScreen } from "@/components/RunVerdictScreen";
import { DuelVerdictScreen } from "@/components/DuelVerdictScreen";
import { HostDuelModal } from "@/components/HostDuelModal";
import {
  PaywallModal,
  type OriginScreen,
  type PendingPaywallAction,
} from "@/components/PaywallModal";
import { CustomDuelModal } from "@/components/CustomDuelModal";
import { TelemetryDrawer } from "@/components/TelemetryDrawer";
import { SignalBridge, type BridgeState } from "@/components/SignalBridge";
import {
  decodeDuelPayload,
  duelPayloadToPairs,
  type DuelPayload,
} from "@/lib/duel";
import {
  BRIDGE_PACKS,
  getDailyPairs,
  getPackById,
  type BridgePack,
  type BridgePair,
} from "@/data/pairs";
import {
  drawCartridgeRun,
  drawRandomPair,
  TOTAL_CONCEPT_COUNT,
  TOTAL_POSSIBLE_PAIRS,
} from "@/data/conceptBank";
import { recordSessionScore } from "@/data/percentiles";
import { SIGNAL_TIERS, SIGNAL_TIER_ORDER } from "@/lib/signals";
import {
  ARCADE_THEMES,
  getThemeCssVars,
  type ThemeCategoryId,
} from "@/lib/themes";
import { soundEngine } from "@/lib/sound";
import {
  DEMO_REVIEWER_KEY,
  isPassUnlocked,
  resetAllDemoStorage,
  validateAndRestoreVaultKey,
} from "@/lib/pass";
import { telemetry } from "@/lib/telemetry";

type ScreenMode = "warmup" | "splash" | "play" | "verdict" | "duel_verdict";
const ONBOARDED_KEY = "bridge_onboarded";

export function SplashScreen() {
  const searchParams = useSearchParams();

  // Challenge URL params: ?challenge=name&score=pts&pack=id
  const challengeName = searchParams.get("challenge")?.trim() || null;
  const challengeScoreRaw = searchParams.get("score")?.trim() || null;
  const challengePackParam = searchParams.get("pack")?.trim() || null;

  // Custom 1v1 Duel URL params: ?customLeft=...&customRight=...&from=...
  const customLeftParam = searchParams.get("customLeft")?.trim() || null;
  const customRightParam = searchParams.get("customRight")?.trim() || null;
  const customFromParam = searchParams.get("from")?.trim() || "A FRIEND";
  const hasCustomDuelUrl = Boolean(customLeftParam && customRightParam);

  // URL-encoded 5-Span Ghost Duel param: ?duel=...
  const urlDuelParam = searchParams.get("duel");
  const urlDuelPayload = useMemo(
    () => decodeDuelPayload(urlDuelParam),
    [urlDuelParam]
  );
  const [previewDuel, setPreviewDuel] = useState<DuelPayload | null>(null);
  const incomingDuel = previewDuel ?? urlDuelPayload;
  const [activeGhostDuel, setActiveGhostDuel] = useState<DuelPayload | null>(
    null
  );

  const challengeScore = useMemo(() => {
    if (!challengeScoreRaw) return null;
    const parsed = Number.parseInt(challengeScoreRaw, 10);
    if (Number.isNaN(parsed)) return null;
    return Math.max(0, Math.min(500, parsed));
  }, [challengeScoreRaw]);

  const challengePack = useMemo(
    () => getPackById(challengePackParam),
    [challengePackParam]
  );
  const hasChallenge = Boolean(challengeName && challengeScore !== null);

  // Dynamic 16-bit category theme state (defaults to Emerald Vault / "daily")
  const [activeTheme, setActiveTheme] = useState<ThemeCategoryId>("daily");

  // App state — fresh visitors ALWAYS start in Locked Free Tier
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [streak, setStreak] = useState(0);
  const [hasPass, setHasPass] = useState(false);

  const [screen, setScreen] = useState<ScreenMode>("splash");
  const [playMode, setPlayMode] = useState<PlayMode>("standard");
  const [activePack, setActivePack] = useState<BridgePack>(BRIDGE_PACKS[0]);
  const [activePairs, setActivePairs] = useState<BridgePair[]>(() =>
    getDailyPairs()
  );
  const [runSessionKey, setRunSessionKey] = useState(0);
  const sessionSeenHashesRef = useRef<Set<string>>(new Set());

  // Completed run results for Screen 3
  const [verdictResults, setVerdictResults] = useState<RoundResult[]>([]);
  const [redeemIndex, setRedeemIndex] = useState<number | null>(null);

  // Modals
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreCode, setRestoreCode] = useState("");
  const [restoreMessage, setRestoreMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallOrigin, setPaywallOrigin] = useState<OriginScreen>("splash");
  const [pendingAction, setPendingAction] = useState<PendingPaywallAction>({
    trigger: "general",
  });

  const [hostDuelOpen, setHostDuelOpen] = useState(false);
  const [customDuelOpen, setCustomDuelOpen] = useState(false);
  const [iosFullscreenToast, setIosFullscreenToast] = useState(false);

  // Hydrate persisted state & Screen 0 onboarding gate from localStorage after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedSound = window.localStorage.getItem("bridge_sound");
        if (savedSound === "off") {
          setSoundEnabled(false);
          soundEngine.setMuted(true);
        }
        const savedStreak = window.localStorage.getItem("bridge_streak");
        if (savedStreak) {
          const n = Number.parseInt(savedStreak, 10);
          if (!Number.isNaN(n) && n >= 0) setStreak(n);
        }
        setHasPass(isPassUnlocked());

        // Drop new visitors directly into Screen 0 Warm-Up unless opening an incoming ?duel= link
        const onboarded = window.localStorage.getItem(ONBOARDED_KEY) === "true";
        if (!onboarded && !urlDuelPayload) {
          setScreen("warmup");
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [urlDuelPayload]);

  useEffect(() => {
    if (!iosFullscreenToast) return;
    const t = window.setTimeout(() => setIosFullscreenToast(false), 4500);
    return () => window.clearTimeout(t);
  }, [iosFullscreenToast]);

  const handleToggleFullscreen = async () => {
    const isIOS =
      typeof navigator !== "undefined" &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const el = document.documentElement;
    if (isIOS || !el.requestFullscreen) {
      setIosFullscreenToast(true);
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIosFullscreenToast(true);
    }
  };

  const completeOnboardingAndStart = () => {
    try {
      window.localStorage.setItem(ONBOARDED_KEY, "true");
    } catch {
      // ignore
    }
    launchDeck("daily");
  };

  const handleToggleSound = () => {
    soundEngine.unlock();
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setMuted(!next);
      try {
        window.localStorage.setItem("bridge_sound", next ? "on" : "off");
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Live animated hero preview cycle on Splash
  const [heroState, setHeroState] = useState<BridgeState>("connected");

  useEffect(() => {
    if (screen !== "splash") return;
    let t1: number;
    let t2: number;
    let t3: number;

    const runCycle = () => {
      t1 = window.setTimeout(() => {
        setHeroState("idle");
        t2 = window.setTimeout(() => {
          setHeroState("evaluating");
          t3 = window.setTimeout(() => {
            setHeroState("connected");
          }, 1150);
        }, 1250);
      }, 3800);
    };

    runCycle();
    const interval = window.setInterval(runCycle, 6200);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [screen]);

  const openPaywall = (action: PendingPaywallAction) => {
    const origin: OriginScreen =
      screen === "play"
        ? "playing"
        : screen === "verdict"
          ? "verdict"
          : screen === "duel_verdict"
            ? "duel_verdict"
            : "splash";
    setPaywallOrigin(origin);
    setPendingAction(action);
    setPaywallOpen(true);
  };

  const handleExecutePendingAction = (action: PendingPaywallAction) => {
    setPaywallOpen(false);
    switch (action.trigger) {
      case "endless":
        launchEndlessRush();
        break;
      case "deck":
        launchDeck(action.deckId ?? "daily");
        break;
      case "host_duel":
        setHostDuelOpen(true);
        break;
      case "duel_rematch":
        launchRematchRun();
        break;
      case "redeem":
        if (typeof action.spanIndex === "number") {
          handleRedeemSpan(action.spanIndex);
        }
        break;
      case "custom_duel":
        setCustomDuelOpen(true);
        break;
      case "header_free":
      case "genius_answers":
      case "general":
      default:
        break;
    }
  };

  const launchGhostDuel = (duel: DuelPayload) => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const pairs = duelPayloadToPairs(duel);
    setActiveGhostDuel(duel);
    setActivePack({
      id: duel.category,
      code: "1V1",
      name: `DUEL VS ${duel.hostName}`,
      tagline: "Guest-plays-free 1v1 ghost race",
      locked: false,
      accentColor: "#00F0FF",
      comboLabel: "5-Span Ghost Duel",
    });
    setActivePairs(pairs);
    setActiveTheme(duel.category);
    setPlayMode("ghost_duel");
    setRedeemIndex(null);
    setRunSessionKey((k) => k + 1);
    telemetry.track("duel_accepted", {
      hostName: duel.hostName,
      category: duel.category,
      spanCount: duel.spans.length,
    });
    setScreen("play");
  };

  const launchRematchRun = () => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const pairs = drawCartridgeRun("daily", 5, sessionSeenHashesRef.current);
    setActiveGhostDuel(null);
    setActivePack({
      id: "daily",
      code: "REMATCH",
      name: "REMATCH DUEL",
      tagline: "Fresh 5-span procedural rematch run",
      locked: false,
      accentColor: "#F4C95D",
      comboLabel: "5-Span Rematch",
    });
    setActivePairs(pairs);
    setActiveTheme(pairs[0]?.category ?? "daily");
    setPlayMode("standard");
    setRedeemIndex(null);
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const launchDeck = (packId: ThemeCategoryId) => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const pack = getPackById(packId);
    const pairs =
      packId === "daily"
        ? getDailyPairs()
        : drawCartridgeRun(packId, 5, sessionSeenHashesRef.current);

    setActivePack(pack);
    setActivePairs(pairs);
    setActiveTheme(pairs[0]?.category ?? packId);
    setPlayMode("standard");
    setRedeemIndex(null);
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const launchEndlessRush = () => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const firstPair = drawRandomPair("mix", sessionSeenHashesRef.current);
    setActivePack({
      id: "daily",
      code: "INF-00",
      name: "ENDLESS RUSH",
      tagline: "Infinite procedural survival across 124K+ pairs",
      locked: false,
      accentColor: "#F4C95D",
      comboLabel: "124K+ Combos",
    });
    setActivePairs([firstPair]);
    setActiveTheme(firstPair.category);
    setPlayMode("endless");
    setRedeemIndex(null);
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const launchCustomDuel = (left: string, right: string, fromName: string) => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const duelPair: BridgePair = {
      id: `custom-${Date.now()}`,
      left: left.toUpperCase(),
      right: right.toUpperCase(),
      packId: "daily",
      category: "tech",
      difficulty: 3,
      sampleGeniusAnswer: "",
      sampleGeniusWhy: "",
    };
    setActivePack({
      id: "tech",
      code: "1V1",
      name: `DUEL FROM ${fromName.toUpperCase()}`,
      tagline: "Custom head-to-head lateral duel",
      locked: false,
      accentColor: "#00F0FF",
      comboLabel: "Custom 1v1",
    });
    setActivePairs([duelPair]);
    setActiveTheme("tech");
    setPlayMode("custom_duel");
    setRedeemIndex(null);
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const handleRedeemSpan = (roundIdx: number) => {
    const target = verdictResults[roundIdx];
    if (!target) return;
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    setRedeemIndex(roundIdx);
    setActivePairs([target.pair]);
    setActiveTheme(target.pair.category);
    setPlayMode("redeem");
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const handleRunComplete = (results: RoundResult[], totalScore: number) => {
    setVerdictResults(results);
    const normalized =
      results.length > 0
        ? Math.round((totalScore / (results.length * 100)) * 500)
        : 0;
    recordSessionScore(normalized);

    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const lastDay = window.localStorage.getItem("bridge_last_day");
      if (lastDay !== todayKey) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        window.localStorage.setItem("bridge_streak", String(nextStreak));
        window.localStorage.setItem("bridge_last_day", todayKey);
      }
    } catch {
      // ignore
    }

    if (playMode === "ghost_duel" && activeGhostDuel) {
      const hostTotal = activeGhostDuel.spans.reduce(
        (sum, sp) => sum + sp.hostScore,
        0
      );
      const margin = totalScore - hostTotal;
      telemetry.track("duel_completed", {
        hostName: activeGhostDuel.hostName,
        guestTotal: totalScore,
        hostTotal,
        won: margin > 0,
        margin,
      });
      setActiveTheme(activeGhostDuel.category);
      setScreen("duel_verdict");
      return;
    }

    if (playMode === "ghost_duel" && activeGhostDuel) {
      const hostTotal = activeGhostDuel.spans.reduce(
        (sum, sp) => sum + sp.hostScore,
        0
      );
      const margin = totalScore - hostTotal;
      telemetry.track("duel_completed", {
        hostName: activeGhostDuel.hostName,
        guestTotal: totalScore,
        hostTotal,
        won: margin > 0,
        margin,
      });
      setActiveTheme(activeGhostDuel.category);
      setScreen("duel_verdict");
      return;
    }

    setActiveTheme(activePack.id);
    setScreen("verdict");
  };

  const handleRedeemComplete = (updatedResult: RoundResult) => {
    if (redeemIndex !== null) {
      setVerdictResults((prev) =>
        prev.map((item, i) => (i === redeemIndex ? updatedResult : item))
      );
    }
    setRedeemIndex(null);
    setPlayMode("standard");
    setActiveTheme(activePack.id);
    setScreen("verdict");
  };

  const handleRestoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { ok, normalizedKey } = validateAndRestoreVaultKey(restoreCode);
    if (ok) {
      setHasPass(true);
      soundEngine.unlock();
      soundEngine.playTierReveal("GENIUS");
      telemetry.track("vault_key_restored", {
        vaultKey: normalizedKey,
        isDemoKey: normalizedKey === DEMO_REVIEWER_KEY,
      });
      setRestoreMessage({
        ok: true,
        text: `Vault Key ${normalizedKey} verified! PRO unlocked.`,
      });
      window.setTimeout(() => {
        setRestoreOpen(false);
        setRestoreCode("");
        setRestoreMessage(null);
      }, 1100);
    } else {
      soundEngine.playValidationError();
      setRestoreMessage({
        ok: false,
        text: `Invalid key. Use a minted BRDG-XXXX key or demo key ${DEMO_REVIEWER_KEY}.`,
      });
    }
  };

  const handleResetDemo = () => {
    soundEngine.stopRoundBeat();
    resetAllDemoStorage();
    telemetry.clear();
    sessionSeenHashesRef.current.clear();
    setHasPass(false);
    setStreak(0);
    setSoundEnabled(true);
    soundEngine.setMuted(false);
    setVerdictResults([]);
    setRedeemIndex(null);
    setPreviewDuel(null);
    setActiveGhostDuel(null);
    setActiveTheme("daily");
    setScreen(urlDuelPayload ? "splash" : "warmup");
  };

  return (
    <div
      className="bg-arcade-board flex min-h-dvh flex-col"
      style={getThemeCssVars(activeTheme)}
      data-arcade-theme={activeTheme}
    >
      {/* Very faint 3% CRT scanline overlay */}
      <div className="crt-scanlines" aria-hidden="true" />

      <AppHeader
        variant={
          screen === "warmup"
            ? "warmup"
            : screen === "play"
              ? "playing"
              : "default"
        }
        streak={streak}
        soundEnabled={soundEnabled}
        hasPass={hasPass}
        onToggleSound={handleToggleSound}
        onOpenPaywall={() => openPaywall({ trigger: "header_free" })}
        onLogoClick={() => {
          soundEngine.stopRoundBeat();
          setActiveTheme("daily");
          setScreen(screen === "warmup" ? "warmup" : "splash");
        }}
      />

      {/* Desktop Live PostHog Telemetry Drawer */}
      <TelemetryDrawer onResetDemo={handleResetDemo} />

      {screen === "warmup" ? (
        <WarmupScreen
          onComplete={completeOnboardingAndStart}
          onSkip={completeOnboardingAndStart}
        />
      ) : screen === "play" ? (
        <ActivePlayStage
          key={runSessionKey}
          pack={activePack}
          pairs={activePairs}
          playMode={playMode}
          ghostDuel={activeGhostDuel}
          hasPass={hasPass}
          paused={paywallOpen || restoreOpen}
          onThemeChange={setActiveTheme}
          onOpenPaywall={() => openPaywall({ trigger: "genius_answers" })}
          onExit={() => {
            soundEngine.stopRoundBeat();
            setActiveTheme("daily");
            setScreen(redeemIndex !== null ? "verdict" : "splash");
          }}
          onRunComplete={handleRunComplete}
          onRedeemComplete={handleRedeemComplete}
        />
      ) : screen === "duel_verdict" && activeGhostDuel ? (
        <DuelVerdictScreen
          duel={activeGhostDuel}
          guestResults={verdictResults}
          streak={streak}
          hasPass={hasPass}
          onOpenPaywall={openPaywall}
          onStartRematch={launchRematchRun}
          onPlayDaily={() => launchDeck("daily")}
          onResetDemo={handleResetDemo}
        />
      ) : screen === "verdict" ? (
        <RunVerdictScreen
          pack={activePack}
          results={verdictResults}
          streak={streak}
          hasPass={hasPass}
          onOpenPaywall={openPaywall}
          onOpenHostDuel={() => setHostDuelOpen(true)}
          onRedeemSpan={handleRedeemSpan}
          onStartEndless={launchEndlessRush}
          onStartDeck={launchDeck}
          onOpenCustomDuel={() => setCustomDuelOpen(true)}
          onPlayAgain={() => launchDeck("daily")}
          onResetDemo={handleResetDemo}
        />
      ) : (
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-between px-3 pt-4 pb-8 sm:px-4 sm:pt-6">
          <div className="flex flex-col gap-4">
            {/* GUEST-PLAYS-FREE 1v1 GHOST DUEL CHALLENGE SPLASH (?duel=...) */}
            {incomingDuel && (
              <section
                aria-label="Incoming 1v1 Ghost Duel Challenge"
                className="pixel-card border-[#00F0FF] p-4 shadow-[0_0_28px_-6px_rgba(0,240,255,0.45)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="border-2 border-[#00F59B] bg-[#00F59B]/15 px-2 py-0.5 font-pixel text-[7px] text-[#00F59B] uppercase sm:text-[8px]">
                    GUEST PASS: FREE TO PLAY
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[#00F0FF]">
                    {incomingDuel.spans.length} ROUNDS
                  </span>
                </div>

                <h1 className="mt-3 font-pixel text-[10px] leading-relaxed text-[#F4F6FA] uppercase sm:text-xs">
                  ⚔️ {incomingDuel.hostName} CHALLENGED YOU TO A 1v1 DUEL
                </h1>
                <p className="mt-1.5 font-mono text-xs text-[#9BB0A8]">
                  Play the exact same {incomingDuel.spans.length} rounds blind —
                  each reveal flips open {incomingDuel.hostName}&apos;s hidden
                  ghost bridge!
                </p>

                <button
                  type="button"
                  onClick={() => launchGhostDuel(incomingDuel)}
                  className="pixel-btn mt-3.5 flex w-full items-center justify-between border-[#00F0FF] bg-[#00F0FF] px-4 py-3 font-pixel text-[9px] text-[#081210] uppercase sm:text-[10px]"
                >
                  <span>
                    ▶ ACCEPT DUEL ({incomingDuel.spans.length} ROUNDS)
                  </span>
                  <span>&gt;&gt;</span>
                </button>
              </section>
            )}

            {/* Custom 1v1 Duel Incoming URL Banner */}
            {hasCustomDuelUrl && customLeftParam && customRightParam && (
              <div className="border-2 border-[#00F0FF] bg-[#00F0FF]/15 p-3.5 shadow-[0_4px_0_rgba(0,0,0,0.65)]">
                <div className="flex items-center justify-between gap-2 font-mono">
                  <div>
                    <p className="font-pixel text-[8px] text-[#00F0FF] uppercase">
                      ⚔️ 1v1 DUEL FROM {customFromParam.toUpperCase()}
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#F4F6FA]">
                      {customLeftParam.toUpperCase()} ↔{" "}
                      {customRightParam.toUpperCase()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      launchCustomDuel(
                        customLeftParam,
                        customRightParam,
                        customFromParam
                      )
                    }
                    className="pixel-btn shrink-0 border-[#00F0FF] bg-[#00F0FF] px-3 py-2 font-pixel text-[8px] text-[#081210] uppercase"
                  >
                    PLAY &gt;&gt;
                  </button>
                </div>
              </div>
            )}

            {/* Challenge URL Banner (?challenge=name&score=pts&pack=id) */}
            {hasChallenge && (
              <div
                role="status"
                className="border-2 border-[#F4C95D] bg-[#F4C95D]/15 px-3.5 py-2.5 shadow-[0_4px_0_rgba(0,0,0,0.65)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 bg-[#F4C95D]" />
                    <span className="font-pixel text-[8px] text-[#F4C95D] uppercase sm:text-[9px]">
                      BEAT {challengeName?.toUpperCase()}&apos;S{" "}
                      {challengeScore}/500 RUN
                    </span>
                  </div>
                  <span className="shrink-0 border border-[#F4C95D]/50 bg-[#081210] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F4C95D]">
                    {challengePack.code}
                  </span>
                </div>
              </div>
            )}

            {/* Top 16-Bit Arcade Eyebrow */}
            <div className="flex items-center justify-between font-pixel text-[8px] text-[#9BB0A8] uppercase">
              <span>16-BIT LATERAL ARCADE</span>
              <span className="text-[#F4C95D]">
                {TOTAL_CONCEPT_COUNT} CONCEPTS •{" "}
                {Math.floor(TOTAL_POSSIBLE_PAIRS / 1000)}K+ PAIRS
              </span>
            </div>

            {/* Live Animated 16-Bit Hero Card — 100% Clickable (Zero Dead Clicks!) */}
            <button
              type="button"
              onClick={() => {
                telemetry.track("home_bridge_graphic_clicked", {});
                launchDeck("daily");
              }}
              aria-label="Tap preview bridge to play Today's 5 Rounds"
              className="pixel-card group relative w-full cursor-pointer px-3.5 pt-4 pb-3.5 text-left transition-transform hover:border-[#F4C95D] active:translate-y-0.5 sm:px-5 sm:pt-5 sm:pb-4"
            >
              <SignalBridge
                leftWord="BANANA"
                rightWord="NASA"
                state={heroState}
                bridgeWord="RADIATION"
                tier="DEEP_CUT"
                points={90}
              />

              {/* Compact 6-Tier Signal Spectrum + TAP TO PLAY indicator */}
              <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-[var(--theme-border)] pt-3">
                <div
                  className="flex items-center gap-1"
                  aria-label="Signal tier scale"
                >
                  {SIGNAL_TIER_ORDER.map((t) => {
                    const cfg = SIGNAL_TIERS[t];
                    const isHighlighted =
                      heroState === "connected" && t === "DEEP_CUT";
                    return (
                      <span
                        key={t}
                        title={`${cfg.label} (${cfg.points} pts)`}
                        className="h-2 w-4 transition-all sm:w-5"
                        style={{
                          backgroundColor: cfg.color,
                          opacity: isHighlighted ? 1 : 0.35,
                          boxShadow: isHighlighted
                            ? `0 0 8px ${cfg.color}`
                            : "none",
                        }}
                      />
                    );
                  })}
                  <span className="ml-1.5 font-mono text-[10px] font-bold text-[#9BB0A8]">
                    0→100 PTS
                  </span>
                </div>

                <span className="font-pixel text-[7px] text-[#F4C95D] uppercase transition-transform group-hover:translate-x-0.5 sm:text-[8px]">
                  TAP TO PLAY &gt;&gt;
                </span>
              </div>
            </button>

            {/* One-Line Hook */}
            <p className="text-center font-mono text-sm font-bold leading-snug text-[#F4F6FA]">
              Connect two unrelated ideas in{" "}
              <span className="text-[#F4C95D]">1–3 words</span>. Deeper links
              score higher.
            </p>

            {/* ONE Dominant Gold Primary CTA */}
            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={() => launchDeck("daily")}
                className="pixel-btn flex w-full items-center justify-between border-[#F4C95D] bg-[#F4C95D] px-4 py-3.5 font-pixel text-[10px] text-[#081210] uppercase sm:text-xs"
              >
                <span>▶ PLAY TODAY&apos;S 5 ROUNDS</span>
                <span>&gt;&gt;</span>
              </button>

              {hasPass && (
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={launchEndlessRush}
                    className="font-mono text-xs font-bold text-[#00F59B] uppercase hover:underline"
                  >
                    [ ♾️ Endless Rush ]
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomDuelOpen(true)}
                    className="font-mono text-xs font-bold text-[#00F0FF] uppercase hover:underline"
                  >
                    [ ⚔️ Custom 1v1 Duel ]
                  </button>
                </div>
              )}
            </div>

            {/* 6 Visual 16-Bit Category Cartridges Shelf */}
            <section
              aria-label="Category Cartridges"
              className="mt-1 border-t-2 border-[var(--theme-border)] pt-4"
            >
              <div className="mb-2.5 flex items-center justify-between font-pixel text-[8px] text-[#9BB0A8] uppercase">
                <span>6 CATEGORY CARTRIDGES</span>
                <span className="text-[#F4C95D]">126K+ PAIRS</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {BRIDGE_PACKS.map((cart) => {
                  const theme = ARCADE_THEMES[cart.id];
                  const isLocked = cart.locked && !hasPass;
                  return (
                    <button
                      key={cart.id}
                      type="button"
                      onClick={() => {
                        if (isLocked) {
                          openPaywall({
                            trigger: "deck",
                            deckId: cart.id,
                            deckName: cart.name,
                          });
                        } else {
                          launchDeck(cart.id);
                        }
                      }}
                      onMouseEnter={() => setActiveTheme(cart.id)}
                      onMouseLeave={() => setActiveTheme("daily")}
                      className="pixel-btn relative flex flex-col justify-between overflow-hidden bg-[#081210]/90 p-2.5 text-left"
                      style={{
                        borderColor: isLocked
                          ? "var(--theme-border)"
                          : theme.accent,
                      }}
                    >
                      <span
                        className="absolute top-0 right-0 left-0 h-1.5"
                        style={{ backgroundColor: theme.accent }}
                      />
                      <div className="mt-1.5 flex w-full items-center justify-between gap-2 font-mono text-[10px] text-[#9BB0A8]">
                        <span className="shrink-0 font-bold">{cart.code}</span>
                        <span
                          className="shrink-0 font-bold"
                          style={{ color: theme.accent }}
                        >
                          {isLocked ? "🔒" : "PLAY >>"}
                        </span>
                      </div>
                      <div className="mt-1.5 font-pixel text-[8px] leading-relaxed text-[#F4F6FA] uppercase">
                        {cart.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[#9BB0A8]">
                        {cart.comboLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Quiet Bottom Footer Row: How to Play, Restore Pass, Fullscreen, Reset Demo */}
          <footer className="mt-6 flex flex-col items-center gap-2 border-t-2 border-[var(--theme-border)]/70 pt-3.5 font-mono text-[11px] text-[#9BB0A8]">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTheme("daily");
                  setScreen("warmup");
                }}
                className="font-bold hover:text-[#F4C95D]"
              >
                [ How to Play ]
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestoreOpen(true);
                  setRestoreMessage(null);
                }}
                className="font-bold hover:text-[#F4F6FA]"
              >
                [ Restore Pass ]
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="font-bold hover:text-[#F4F6FA]"
              >
                [ Fullscreen ]
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="text-[10px] font-bold uppercase opacity-75 transition-colors hover:text-[#FF4757] hover:opacity-100"
            >
              [ Switch to Free / Reset Demo ]
            </button>
          </footer>
        </main>
      )}

      {/* iOS Fullscreen Add to Home Screen Tip Toast */}
      {iosFullscreenToast && (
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
              onClick={() => setIosFullscreenToast(false)}
              className="font-mono text-xs text-[#9BB0A8] hover:text-[#F4F6FA]"
              aria-label="Dismiss tip"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Screen 4: Accountless Option B Geo-PPP Paywall Modal */}
      <PaywallModal
        open={paywallOpen}
        originScreen={paywallOrigin}
        pendingAction={pendingAction}
        onClose={() => setPaywallOpen(false)}
        onUnlocked={() => setHasPass(true)}
        onExecutePendingAction={handleExecutePendingAction}
      />

      {/* Host 1v1 Ghost Duel Modal (PRO) */}
      <HostDuelModal
        open={hostDuelOpen}
        category={activePack.id}
        results={verdictResults}
        onClose={() => setHostDuelOpen(false)}
        onPreviewAsGuest={(payload) => {
          setPreviewDuel(payload);
          setActiveTheme(payload.category);
          setScreen("splash");
        }}
      />

      {/* Custom 1v1 Duel Builder Modal */}
      <CustomDuelModal
        open={customDuelOpen}
        onClose={() => setCustomDuelOpen(false)}
        onPlayNow={launchCustomDuel}
      />

      {/* Vault Key Restore Modal */}
      {restoreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-pass-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          onClick={() => setRestoreOpen(false)}
        >
          <div
            className="pixel-card w-full max-w-sm p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[var(--theme-border)] pb-3">
              <h2
                id="restore-pass-title"
                className="font-pixel text-[9px] text-[#F4C95D] uppercase"
              >
                RESTORE VAULT KEY
              </h2>
              <button
                type="button"
                onClick={() => setRestoreOpen(false)}
                className="font-mono text-xs text-[#9BB0A8] hover:text-[#F4F6FA]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 font-mono text-xs leading-relaxed text-[#9BB0A8]">
              Enter your minted Vault Key (e.g.{" "}
              <span className="font-bold text-[#F4F6FA]">BRDG-7K92</span>) or
              demo key{" "}
              <span className="font-bold text-[#00F59B]">
                {DEMO_REVIEWER_KEY}
              </span>{" "}
              to unlock PRO instantly.
            </p>

            <form onSubmit={handleRestoreSubmit} className="mt-3.5 space-y-2.5">
              <input
                type="text"
                value={restoreCode}
                onChange={(e) => {
                  setRestoreCode(e.target.value);
                  if (restoreMessage) setRestoreMessage(null);
                }}
                placeholder="BRDG-XXXX or BRIDGE-8XPM"
                className="w-full border-2 border-[var(--theme-border)] bg-[#081210] px-3 py-2.5 font-mono text-base font-bold text-[#F4F6FA] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#9BB0A8]/60 focus:border-[#00F59B] focus:outline-none"
              />
              <button
                type="submit"
                className="pixel-btn w-full border-[#00F59B] bg-[#00F59B] py-2.5 font-pixel text-[9px] text-[#081210] uppercase"
              >
                UNLOCK VAULT KEY
              </button>
            </form>

            {restoreMessage && (
              <p
                className={`mt-3 border-2 px-3 py-2 font-mono text-[11px] leading-snug ${
                  restoreMessage.ok
                    ? "border-[#00F59B] bg-[#00F59B]/10 text-[#00F59B]"
                    : "border-[#FF4757] bg-[#FF4757]/10 text-[#FF4757]"
                }`}
              >
                {restoreMessage.text}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
