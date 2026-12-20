"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import BridgeHeroScene, {
  DesktopStarfieldSky,
} from "@/components/hero/BridgeHeroScene";
import {
  HERO_THEMES,
  getSkySlotByHour,
  type SkySlot,
} from "@/components/hero/heroThemes";
import {
  HERO_PAIRS,
  type HeroPairId,
} from "@/components/hero/spritePairs";
import {
  buildCustomDuelPayload,
  decodeDuelPayload,
  duelPayloadToPairs,
  type DuelPayload,
} from "@/lib/duel";
import {
  BRIDGE_PACKS,
  getDailyPairs,
  getDailyPuzzleNumber,
  getPackById,
  getTodayDateSeed,
  type BridgePack,
  type BridgePair,
} from "@/data/pairs";
import {
  drawCartridgeRun,
  drawRandomPair,
} from "@/data/conceptBank";
import { recordSessionScore } from "@/data/percentiles";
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
type HomeDrawerTab = "categories" | "endless" | "duels";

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

  // URL-encoded 1/3/5-Pair Duel param: ?duel=... (plus backward-compatible ?customLeft=&customRight=)
  const urlDuelParam = searchParams.get("duel");
  const urlDuelPayload = useMemo(() => {
    const decoded = decodeDuelPayload(urlDuelParam);
    if (decoded) return decoded;
    if (customLeftParam && customRightParam) {
      return buildCustomDuelPayload(customFromParam, [
        { left: customLeftParam, right: customRightParam },
      ]);
    }
    return null;
  }, [urlDuelParam, customLeftParam, customRightParam, customFromParam]);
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

  // Telemetry debug param: ?debug=1 auto-opens Live Telemetry Drawer on desktop
  const debugOpen = searchParams.get("debug") === "1";

  // Calm Hero Scene state (hydrated cleanly post-mount to avoid SSR mismatch)
  const [skySlot, setSkySlot] = useState<SkySlot>("dusk");
  const [homePairId, setHomePairId] = useState<HeroPairId>("banana-nasa");
  const [dayOffset, setDayOffset] = useState<number>(0);

  const homePair = useMemo(
    () => HERO_PAIRS.find((p) => p.id === homePairId) ?? HERO_PAIRS[0],
    [homePairId]
  );
  const activeHeroTheme = HERO_THEMES[skySlot];
  const desktopUpperSkyStyle = useMemo<React.CSSProperties>(() => {
    const c0 = activeHeroTheme.bgStops[0]?.[1] ?? "#12081f";
    const c1 = activeHeroTheme.bgStops[1]?.[1] ?? "#241152";
    const c2 = activeHeroTheme.bgStops[2]?.[1] ?? "#421b6d";
    const c3 = activeHeroTheme.bgStops[3]?.[1] ?? "#a03177";
    return {
      background: `linear-gradient(180deg, ${c0} 0%, ${c1} 52%, ${c2} 84%, ${c3} 100%)`,
    };
  }, [activeHeroTheme]);
  const dailyNumber = useMemo(
    () => getDailyPuzzleNumber(dayOffset),
    [dayOffset]
  );
  const dailyDateLabel = useMemo(
    () => getTodayDateSeed(dayOffset),
    [dayOffset]
  );

  // Expandable bottom tabs on Screen 1
  const [activeTab, setActiveTab] = useState<HomeDrawerTab | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const maxScrollAfterOpenRef = useRef(0);
  const closeTimerRef = useRef<number | null>(null);

  // Dynamic 16-bit category theme state (defaults to Neon Arcade / "daily")
  const [activeTheme, setActiveTheme] = useState<ThemeCategoryId>("daily");

  // App state — fresh visitors ALWAYS start in Locked Free Tier
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [streak, setStreak] = useState(0);
  const [hasPass, setHasPass] = useState(false);

  const [screen, setScreen] = useState<ScreenMode>("splash");
  const [playMode, setPlayMode] = useState<PlayMode>("standard");
  const [activePack, setActivePack] = useState<BridgePack>(BRIDGE_PACKS[0]);
  const [activePairs, setActivePairs] = useState<BridgePair[]>(() =>
    getDailyPairs(0)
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

  // Hydrate persisted state + 6-hour sky rotation + non-spoiler Home pair rotation post-mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSkySlot(getSkySlotByHour());

      try {
        // Rotate Home pair across HERO_PAIRS on each fresh Home visit
        const rawVisit = window.localStorage.getItem("bridge_home_visit_idx");
        const prevIdx = rawVisit ? Number.parseInt(rawVisit, 10) : -1;
        const nextIdx =
          Number.isNaN(prevIdx) || prevIdx < 0
            ? 0
            : (prevIdx + 1) % HERO_PAIRS.length;
        window.localStorage.setItem("bridge_home_visit_idx", String(nextIdx));
        const selectedPair = HERO_PAIRS[nextIdx] ?? HERO_PAIRS[0];
        setHomePairId(selectedPair.id);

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
      } catch {
        // ignore storage errors
      }

      telemetry.track("home_viewed", {
        hasIncomingDuel: Boolean(urlDuelPayload),
        skySlot: getSkySlotByHour(),
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [urlDuelPayload]);

  useEffect(() => {
    if (!iosFullscreenToast) return;
    const t = window.setTimeout(() => setIosFullscreenToast(false), 4500);
    return () => window.clearTimeout(t);
  }, [iosFullscreenToast]);

  // Safe scroll-up auto-collapse guardrail: ONLY collapse when user scrolled past 120px and returned to <=16px
  useEffect(() => {
    if (screen !== "splash" || !activeTab) return;
    const handleScroll = () => {
      if (window.scrollY > maxScrollAfterOpenRef.current) {
        maxScrollAfterOpenRef.current = window.scrollY;
      }
      if (maxScrollAfterOpenRef.current > 120 && window.scrollY <= 16) {
        setActiveTab(null);
        maxScrollAfterOpenRef.current = 0;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [screen, activeTab]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const closeDrawer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeTimerRef.current = window.setTimeout(() => {
      setActiveTab(null);
      maxScrollAfterOpenRef.current = 0;
      closeTimerRef.current = null;
    }, 220);
  }, []);

  const handleTabClick = (tab: HomeDrawerTab) => {
    if (activeTab === tab) {
      closeDrawer();
      return;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    maxScrollAfterOpenRef.current = 0;
    setActiveTab(tab);
    telemetry.track("home_mode_preview_clicked", { mode: tab, hasPass });
    window.setTimeout(() => {
      drawerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 140);
  };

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
      comboLabel: "5-Round Ghost Duel",
    });
    setActivePairs(pairs);
    setActiveTheme(duel.category);
    setPlayMode("ghost_duel");
    setRedeemIndex(null);
    setActiveTab(null);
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
      name: "1V1 DUEL RUN",
      tagline: "Fresh 5-round procedural duel run",
      locked: false,
      accentColor: "#ff2d8f",
      comboLabel: "5-Round Duel",
    });
    setActivePairs(pairs);
    setActiveTheme(pairs[0]?.category ?? "daily");
    setPlayMode("standard");
    setRedeemIndex(null);
    setActiveTab(null);
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const launchDeck = (packId: ThemeCategoryId) => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const pack = getPackById(packId);
    const pairs =
      packId === "daily"
        ? getDailyPairs(dayOffset)
        : drawCartridgeRun(packId, 5, sessionSeenHashesRef.current);

    setActiveGhostDuel(null);
    setActivePack(pack);
    setActivePairs(pairs);
    setActiveTheme(pairs[0]?.category ?? packId);
    setPlayMode("standard");
    setRedeemIndex(null);
    setActiveTab(null);
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const launchEndlessRush = () => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const firstPair = drawRandomPair("mix", sessionSeenHashesRef.current);
    setActiveGhostDuel(null);
    setActivePack({
      id: "daily",
      code: "INF-00",
      name: "ENDLESS RUSH",
      tagline: "Infinite procedural survival across 126K+ pairs",
      locked: false,
      accentColor: "#ff2d8f",
      comboLabel: "126K+ Pairs",
    });
    setActivePairs([firstPair]);
    setActiveTheme(firstPair.category);
    setPlayMode("endless");
    setRedeemIndex(null);
    setActiveTab(null);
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
    setActiveGhostDuel(null);
    setActivePack({
      id: "tech",
      code: "1V1",
      name: `DUEL FROM ${fromName.toUpperCase()}`,
      tagline: "Custom head-to-head lateral duel",
      locked: false,
      accentColor: "#52C7D4",
      comboLabel: "Custom 1v1",
    });
    setActivePairs([duelPair]);
    setActiveTheme("tech");
    setPlayMode("custom_duel");
    setRedeemIndex(null);
    setActiveTab(null);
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
        if (verdictResults.length > 0) {
          setHostDuelOpen(true);
        } else {
          launchRematchRun();
        }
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
        (sum, sp) => sum + (sp.hostScore ?? 0),
        0
      );
      const margin = totalScore - hostTotal;
      telemetry.track("duel_completed", {
        hostName: activeGhostDuel.hostName,
        guestTotal: totalScore,
        hostTotal,
        won: activeGhostDuel.hasHostScores ? margin > 0 : null,
        margin: activeGhostDuel.hasHostScores ? margin : null,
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
    setActiveTab(null);
    setDayOffset(0);
    setActiveTheme("daily");
    setScreen("splash");
  };

  const isSplash = screen === "splash";

  return (
    <div
      className={
        isSplash
          ? "flex min-h-dvh w-full flex-col bg-[#0b0516] text-[#f3eaff]"
          : "bg-arcade-board flex min-h-dvh flex-col"
      }
      style={isSplash ? undefined : getThemeCssVars(activeTheme)}
      data-arcade-theme={activeTheme}
    >
      {/* Subtle 2% CRT scanline overlay (omitted on Screen 1 calm hero for crisp pixel art) */}
      {!isSplash && <div className="crt-scanlines" aria-hidden="true" />}

      {/* Standard AppHeader for Active Play, Practice & Verdict screens */}
      {!isSplash && (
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
            setScreen("splash");
          }}
        />
      )}

      {/* Desktop Live PostHog Telemetry Drawer + QA Preview Controls */}
      <TelemetryDrawer
        onResetDemo={handleResetDemo}
        skySlot={skySlot}
        onSkySlotChange={setSkySlot}
        homePairId={homePairId}
        onHomePairChange={setHomePairId}
        dayOffset={dayOffset}
        dailyNumber={dailyNumber}
        dailyDateLabel={dailyDateLabel}
        onDayOffsetChange={setDayOffset}
        autoOpenDebug={debugOpen}
      />

      {screen === "warmup" ? (
        <WarmupScreen
          onStartDaily={() => {
            telemetry.track("home_play_clicked", {
              source: "optional_practice",
            });
            launchDeck("daily");
          }}
          onBackHome={() => {
            setActiveTheme("daily");
            setScreen("splash");
          }}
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
        /* =========================================================
           SCREEN 1: CALM ANIMATED PIXEL-ART HOME
           - Mobile (<1024px): crisp 440px portrait scene
           - Desktop (>=1024px): ONE single continuous sky-to-water backdrop + dedicated Bridge Band + calm dark water CTA zone
           ========================================================= */
        <main className="relative flex w-full flex-1 flex-col overflow-x-hidden bg-[#090414] font-mono text-[#f3eaff]">
          {/* Above-the-fold Hero Viewport */}
          <section className="relative flex min-h-dvh w-full flex-col overflow-hidden bg-[#0e0620] lg:bg-[#090414]">
            {/* Mobile-Only (<1024px) Full Portrait Scene Backdrop */}
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden lg:hidden">
              <BridgeHeroScene
                variant="full"
                skySlot={skySlot}
                pairId={homePair.id}
                className="absolute inset-0"
              />
            </div>

            {/* Subtle 16px Pixel Dot-Matrix Overlay across Desktop Hero */}
            <div
              className="pointer-events-none absolute inset-0 z-[2] hidden lg:block"
              aria-hidden="true"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255, 255, 255, 0.055) 1px, transparent 1px)",
                backgroundSize: "16px 16px",
              }}
            />

            {/* UPPER SKY + DEDICATED ANIMATED BRIDGE BAND */}
            <div className="relative z-10 flex w-full flex-col lg:shrink-0">
              {/* Desktop-Only Unified Upper Sky + Twinkling Starfield + Bridge Deck */}
              <div
                className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden lg:block"
                aria-hidden="true"
              >
                <div
                  className="absolute inset-x-0 top-0 bottom-[73.6px]"
                  style={desktopUpperSkyStyle}
                >
                  <DesktopStarfieldSky skySlot={skySlot} />
                </div>
                <div
                  className="absolute inset-x-0 bottom-0 h-[73.6px]"
                  style={{ backgroundColor: "#0d0620" }}
                />
                <div
                  className="absolute inset-x-0 bottom-[65.6px] h-[8px]"
                  style={{ backgroundColor: activeHeroTheme.deckFill }}
                >
                  <div
                    className="h-[2.4px] w-full"
                    style={{ backgroundColor: activeHeroTheme.deckTop }}
                  />
                </div>
              </div>

              {/* Upper Foreground Column */}
              <div className="relative z-10 mx-auto flex w-full max-w-[440px] flex-col px-5 pt-3.5 min-[390px]:px-6 min-[390px]:pt-4 lg:max-w-[680px] lg:px-8 lg:pt-4 xl:max-w-[720px] xl:pt-5">
              {/* Exact Single-Row Top Bar */}
              <header className="flex h-[44px] items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="flex cursor-pointer items-center gap-[9px] text-[14px] font-bold tracking-[0.14em] whitespace-nowrap text-[#f3eaff]"
                >
                  <span
                    className="block h-[10px] w-[10px] shrink-0 bg-[#ff2d8f]"
                    aria-hidden="true"
                  />
                  <span>BRIDGE</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {streak > 0 && (
                    <span
                      title="Daily streak"
                      className="inline-flex h-9 items-center justify-center gap-1 border border-[#4a2f86] bg-[#0e0620]/75 px-2.5 text-[11px] font-bold tracking-[0.08em] whitespace-nowrap text-[#f3eaff]"
                    >
                      <span aria-hidden="true">🔥</span>
                      <span className="tabular-nums">{streak}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleSound}
                    aria-label={soundEnabled ? "Mute sound" : "Enable sound"}
                    title={soundEnabled ? "Sound ON" : "Sound OFF"}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[#4a2f86] bg-[#0e0620]/75 text-[#f3eaff] transition-colors hover:border-[#6b4fa8]"
                  >
                    {soundEnabled ? (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="M4 9v6h4l5 4V5L8 9H4z" />
                        <path d="M17 9c1.5 1.5 1.5 4.5 0 6" />
                      </svg>
                    ) : (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="M4 9v6h4l5 4V5L8 9H4z" />
                        <path d="M17 9l5 6M22 9l-5 6" />
                      </svg>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openPaywall({ trigger: "header_free" })}
                    className={`inline-flex h-9 cursor-pointer items-center justify-center border bg-[#0e0620]/75 px-2.5 text-[11px] font-bold tracking-[0.08em] whitespace-nowrap uppercase transition-colors ${
                      hasPass
                        ? "border-[#3df0b0] text-[#3df0b0]"
                        : "border-[#ffc857] text-[#ffc857] hover:bg-[#1a0b3c]/90"
                    }`}
                  >
                    {hasPass ? "★ PRO" : "FREE"}
                  </button>
                </div>
              </header>

              {/* Incoming ?duel= Guest-Plays-Free Challenge Splash */}
              {incomingDuel ? (
                <div className="mt-5 border border-[#4a2f86] bg-[#0e0620]/85 p-4 backdrop-blur-[2px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="border border-[#3df0b0] bg-[#0b0516] px-2 py-0.5 text-[10px] font-bold tracking-[0.1em] text-[#3df0b0] uppercase">
                      GUEST PASS: FREE TO PLAY
                    </span>
                    <span className="text-[11px] font-bold text-[#cdbcf0]">
                      {incomingDuel.spans.length}{" "}
                      {incomingDuel.spans.length === 1 ? "ROUND" : "ROUNDS"}
                    </span>
                  </div>

                  <h1
                    className="mt-3 text-[18px] leading-[1.3] font-bold tracking-[0.04em] text-[#f3eaff] uppercase"
                    style={{
                      textShadow: `2px 2px 0 ${activeHeroTheme.titleShadow}`,
                    }}
                  >
                    ⚔️ {incomingDuel.hostName} CHALLENGED YOU TO A 1V1 DUEL
                  </h1>
                  <p className="mt-2 text-[12px] leading-[1.55] text-[#cdbcf0]">
                    {incomingDuel.hasHostScores
                      ? `Play the exact same ${incomingDuel.spans.length} rounds blind—each reveal flips open ${incomingDuel.hostName}'s hidden ghost bridge.`
                      : `Play ${incomingDuel.hostName}'s ${incomingDuel.spans.length} custom ${incomingDuel.spans.length === 1 ? "pair" : "pairs"} free and see your score out of ${incomingDuel.spans.length * 100}!`}
                  </p>

                  <button
                    type="button"
                    onClick={() => launchGhostDuel(incomingDuel)}
                    className="hero-cta-pixel hero-cta-glow mt-4 flex h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 text-[13px] font-bold tracking-[0.07em] uppercase"
                  >
                    <span className="hero-play-blink" aria-hidden="true">
                      <svg
                        width="11"
                        height="13"
                        viewBox="0 0 11 13"
                        fill="currentColor"
                      >
                        <polygon points="0,0 11,6.5 0,13" />
                      </svg>
                    </span>
                    <span>
                      ACCEPT DUEL ({incomingDuel.spans.length}{" "}
                      {incomingDuel.spans.length === 1 ? "ROUND" : "ROUNDS"})
                    </span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Optional compact ?customLeft= or ?challenge= banner */}
                  {hasCustomDuelUrl && customLeftParam && customRightParam && (
                    <div className="mt-3 flex items-center justify-between gap-2 border border-[#ff2d8f] bg-[#0e0620]/85 px-3 py-2 text-[11px]">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-[#ff2d8f] uppercase">
                          ⚔️ 1V1 FROM {customFromParam.toUpperCase()}
                        </div>
                        <div className="truncate font-bold text-[#f3eaff]">
                          {customLeftParam.toUpperCase()} ↔{" "}
                          {customRightParam.toUpperCase()}
                        </div>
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
                        className="shrink-0 bg-[#ff2d8f] px-2.5 py-1.5 text-[10px] font-bold text-[#1a0836] uppercase"
                      >
                        PLAY &gt;&gt;
                      </button>
                    </div>
                  )}

                  {hasChallenge && (
                    <div
                      role="status"
                      className="mt-3 flex items-center justify-between gap-2 border border-[#ffc857] bg-[#0e0620]/85 px-3 py-2 text-[11px]"
                    >
                      <span className="truncate font-bold text-[#ffc857] uppercase">
                        BEAT {challengeName?.toUpperCase()}&apos;S{" "}
                        {challengeScore}/500 RUN
                      </span>
                      <span className="shrink-0 border border-[#4a2f86] bg-[#140928] px-1.5 py-0.5 text-[10px] text-[#cdbcf0]">
                        {challengePack.code}
                      </span>
                    </div>
                  )}

                  {/* Center Headline & Calm Subhead */}
                  <h1
                    className="mt-3 text-center text-[23px] leading-[1.2] font-bold tracking-[0.04em] text-[#f3eaff] uppercase min-[390px]:mt-4 min-[390px]:text-[26px] lg:mt-2.5 lg:text-[32px] lg:leading-[1.15] xl:text-4xl xl:leading-[1.14]"
                    style={{
                      textShadow: `3px 3px 0 ${activeHeroTheme.titleShadow}`,
                    }}
                  >
                    CONNECT TWO
                    <br />
                    RANDOM IDEAS.
                  </h1>
                  <p className="mx-auto mt-2 max-w-[280px] text-center text-[13px] leading-[1.5] text-[#cdbcf0] min-[390px]:mt-2.5 min-[390px]:text-[13.5px] lg:mt-1.5 lg:max-w-lg lg:text-[14px]">
                    Link both in 1–3 words.
                    <br className="lg:hidden" />{" "}
                    Clever beats obvious.
                  </p>

                  {/* Read-Only Synced Example Pair & 2-Row Score Comparison */}
                  <div className="mt-3 text-center text-[10px] tracking-[0.18em] text-[#9f8bc9] uppercase min-[390px]:mt-3.5 lg:mt-2.5">
                    EXAMPLE · {activeHeroTheme.label}
                  </div>
                  <div
                    className="mt-1.5 flex items-center justify-center gap-2.5 select-none lg:gap-4"
                    aria-label={`Example pair ${homePair.leftWord} and ${homePair.rightWord}`}
                  >
                    <div className="border border-[#4a2f86] bg-[#0e0620]/80 px-3.5 py-1.5 text-[13px] font-bold tracking-[0.06em] text-[#f3eaff] min-[390px]:px-[15px] min-[390px]:py-[8px] min-[390px]:text-[13.5px] lg:px-5 lg:py-1.5 lg:text-[15px]">
                      {homePair.leftWord}
                    </div>
                    <div className="flex items-center" aria-hidden="true">
                      <span className="h-[2px] w-3.5 bg-[#6b4fa8] lg:w-6" />
                      <span className="block h-2 w-2 bg-[#ff2d8f] lg:h-2.5 lg:w-2.5" />
                      <span className="h-[2px] w-3.5 bg-[#6b4fa8] lg:w-6" />
                    </div>
                    <div className="border border-[#4a2f86] bg-[#0e0620]/80 px-3.5 py-1.5 text-[13px] font-bold tracking-[0.06em] text-[#f3eaff] min-[390px]:px-[15px] min-[390px]:py-[8px] min-[390px]:text-[13.5px] lg:px-5 lg:py-1.5 lg:text-[15px]">
                      {homePair.rightWord}
                    </div>
                  </div>

                  <div className="mx-auto mt-2.5 flex w-full max-w-[266px] flex-col gap-1 text-[13px] min-[390px]:mt-3 min-[390px]:gap-1.5 min-[390px]:text-[13.5px] lg:mt-2 lg:max-w-[330px] lg:gap-1 lg:text-[13.5px]">
                    <div className="flex justify-between gap-3 text-[#b9a6e0]">
                      <span>“{homePair.lowWord}”</span>
                      <span className="tabular-nums">{homePair.lowScore}</span>
                    </div>
                    <div className="flex justify-between gap-3 font-bold text-[#3df0b0]">
                      <span>“{homePair.highWord}”</span>
                      <span className="tabular-nums">{homePair.highScore}</span>
                    </div>
                  </div>
                </>
              )}
              </div>

              {/* Dedicated Desktop Animated Bridge Band (Zero overlapping text; native-aspect towers/sprites/moon/+100) */}
              <div
                className="relative z-10 mt-1 hidden h-[176px] w-full items-center justify-center lg:flex"
                aria-hidden="true"
              >
                <div className="relative h-[176px] w-[312px]">
                  <BridgeHeroScene
                    variant="desktop_band"
                    skySlot={skySlot}
                    pairId={homePair.id}
                  />
                </div>
              </div>
            </div>

            {/* Action Band (Deep calm dark water below bridge deck on desktop; mt-auto bottom stack on mobile) */}
            <div className="relative z-10 flex flex-1 flex-col justify-end lg:justify-between lg:bg-gradient-to-b lg:from-[#0d0620] lg:to-[#090414]">
              <div className="mx-auto flex w-full max-w-[440px] flex-col px-5 pt-3 pb-5 min-[390px]:px-6 min-[390px]:pb-7 lg:my-auto lg:max-w-[680px] lg:px-8 lg:py-4 xl:max-w-[720px]">
                <button
                  type="button"
                  onClick={() => {
                    telemetry.track("home_play_clicked", {
                      source: "primary_cta",
                      dailyNumber,
                    });
                    launchDeck("daily");
                  }}
                  className={
                    incomingDuel
                      ? "flex h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 border border-[#4a2f86] bg-[#0e0620]/80 text-[13px] font-bold tracking-[0.07em] text-[#f3eaff] uppercase hover:border-[#6b4fa8] lg:mx-auto lg:max-w-[420px]"
                      : "hero-cta-pixel hero-cta-glow flex h-[60px] w-full cursor-pointer items-center justify-center gap-[11px] text-[14px] font-bold tracking-[0.07em] uppercase min-[390px]:h-[62px] min-[390px]:text-[15px] lg:mx-auto lg:max-w-[420px]"
                  }
                >
                  <span className="hero-play-blink" aria-hidden="true">
                    <svg
                      width="11"
                      height="13"
                      viewBox="0 0 11 13"
                      fill="currentColor"
                    >
                      <polygon points="0,0 11,6.5 0,13" />
                    </svg>
                  </span>
                  <span>PLAY TODAY&apos;S 5 ROUNDS</span>
                </button>

                <div className="mt-2.5 text-center text-[11px] text-[#cdbcf0] min-[390px]:mt-3 min-[390px]:text-[11.5px]">
                  Free · No login · About 2 min · DAILY #{dailyNumber}
                </div>

                <div className="mt-0.5 flex min-h-[36px] items-center justify-center gap-2.5 text-[12px] min-[390px]:mt-1 min-[390px]:min-h-[40px] min-[390px]:text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTheme("daily");
                      setScreen("warmup");
                    }}
                    className="cursor-pointer text-[#f3eaff] underline underline-offset-4 transition-colors hover:text-[#3df0b0]"
                  >
                    Try a practice question
                  </button>
                  <span className="text-[#6b4fa8]" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRestoreOpen(true);
                      setRestoreMessage(null);
                    }}
                    className="cursor-pointer text-[#cdbcf0] underline underline-offset-4 transition-colors hover:text-[#f3eaff]"
                  >
                    Restore pass
                  </button>
                </div>

                {/* 3 Clean Thin-Bordered Bottom Tabs (Uniform dark plum surface, select-none, NO stray white boxes) */}
                <div
                  className="mt-2.5 flex gap-2 min-[390px]:mt-4 lg:mx-auto lg:w-full lg:max-w-[680px]"
                  role="tablist"
                  aria-label="Explore BRIDGE modes"
                >
                  {(
                    [
                      { id: "categories", label: "CATEGORIES" },
                      { id: "endless", label: "ENDLESS ∞" },
                      { id: "duels", label: "1V1 DUELS" },
                    ] as const
                  ).map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleTabClick(tab.id)}
                        className={`h-[46px] flex-1 cursor-pointer appearance-none border text-[10px] tracking-[0.06em] whitespace-nowrap select-none transition-colors focus:outline-none focus-visible:border-[#ff2d8f] min-[390px]:text-[10.5px] min-[390px]:tracking-[0.07em] ${
                          isActive
                            ? "border-[#ff2d8f] bg-[#421b6d]/90 font-bold text-white"
                            : "border-[#4a2f86] bg-[#0d0620]/85 text-[#f3eaff] hover:border-[#6b4fa8]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Progressive-Disclosure Expandable Bottom Drawer */}
          <div
            ref={drawerRef}
            className={`hero-drawer-wrap relative z-[2] w-full bg-[#090414] ${
              activeTab ? "open" : ""
            }`}
          >
            <div className="hero-drawer-inner">
              <div className="mx-auto w-full max-w-[440px] px-5 pt-2 pb-12 min-[390px]:px-6 lg:max-w-[680px] lg:px-8 lg:pt-4 xl:max-w-[720px]">
                {activeTab === "categories" && (
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold tracking-[0.08em] text-[#f3eaff] uppercase">
                          {hasPass
                            ? "PLAY 5 FRESH ROUNDS"
                            : "WANT 5 MORE? PICK A VIBE."}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#cdbcf0]">
                          {hasPass
                            ? "126K+ curated pairs · Fresh mix every run"
                            : "126K+ curated pairs · Unlock themed decks with Pro"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={closeDrawer}
                        className="shrink-0 cursor-pointer border border-[#4a2f86] bg-transparent px-2 py-1 text-[10px] text-[#cdbcf0] hover:border-[#6b4fa8] hover:text-[#f3eaff]"
                      >
                        ↑ Hide
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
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
                            className="flex cursor-pointer flex-col justify-between border border-[#3c2270] bg-[#140928] p-3 text-left transition-colors hover:border-[#6b4fa8] hover:bg-[#1c0d38]"
                            style={{ borderTop: `3px solid ${theme.accent}` }}
                          >
                            <div className="mb-2 flex w-full items-center justify-between gap-2 text-[10px] text-[#a792cf]">
                              <span className="shrink-0 font-bold">
                                {cart.code}
                              </span>
                              <span
                                className={`shrink-0 font-bold ${
                                  isLocked ? "text-[#ffc857]" : "text-[#3df0b0]"
                                }`}
                              >
                                {isLocked ? "PRO 🔒" : "PLAY >>"}
                              </span>
                            </div>
                            <div className="text-[12px] leading-snug font-bold text-[#f3eaff] uppercase">
                              {cart.name}
                            </div>
                            <div className="mt-1 text-[10px] leading-snug text-[#9c86c4]">
                              {cart.id === "daily"
                                ? `Today's global board · #${dailyNumber}`
                                : cart.tagline}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab === "endless" && (
                  <div className="lg:mx-auto lg:max-w-[540px]">
                    <div className="mb-3 flex items-center justify-between text-[11px] tracking-[0.1em] text-[#cdbcf0] uppercase">
                      <span>ENDLESS RUSH</span>
                      <button
                        type="button"
                        onClick={closeDrawer}
                        className="cursor-pointer border border-[#4a2f86] bg-transparent px-2 py-1 text-[10px] text-[#cdbcf0] hover:border-[#6b4fa8] hover:text-[#f3eaff]"
                      >
                        ↑ Hide
                      </button>
                    </div>

                    <div className="border border-[#4a2f86] bg-[#140928] p-4">
                      <p className="mb-3.5 text-[12px] leading-[1.6] text-[#cdbcf0]">
                        126K+ curated pairs across 6 themes. Sudden death:{" "}
                        <strong className="text-[#f3eaff]">
                          1 Broken (0 pts)
                        </strong>{" "}
                        ends the run.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (hasPass) {
                            launchEndlessRush();
                          } else {
                            openPaywall({ trigger: "endless" });
                          }
                        }}
                        className="block h-[44px] w-full cursor-pointer border-b-[3px] border-[#b81466] bg-[#ff2d8f] text-[12px] font-bold tracking-[0.06em] text-[#1a0836] uppercase transition-colors hover:bg-[#ff4fa3] lg:mx-auto lg:max-w-[420px]"
                      >
                        {hasPass
                          ? "LAUNCH ENDLESS RUSH >>"
                          : "UNLOCK ENDLESS WITH PRO >>"}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "duels" && (
                  <div className="lg:mx-auto lg:max-w-[540px]">
                    <div className="mb-3 flex items-center justify-between text-[11px] tracking-[0.1em] text-[#cdbcf0] uppercase">
                      <span>1V1 GHOST DUELS</span>
                      <button
                        type="button"
                        onClick={closeDrawer}
                        className="cursor-pointer border border-[#4a2f86] bg-transparent px-2 py-1 text-[10px] text-[#cdbcf0] hover:border-[#6b4fa8] hover:text-[#f3eaff]"
                      >
                        ↑ Hide
                      </button>
                    </div>

                    <div className="border border-[#4a2f86] bg-[#140928] p-4">
                      <p className="mb-3.5 text-[12px] leading-[1.6] text-[#cdbcf0]">
                        Host a 5-round ghost race.{" "}
                        <strong className="text-[#f3eaff]">
                          Friends play completely free
                        </strong>
                        —no sign-up needed.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (hasPass) {
                            if (verdictResults.length > 0) {
                              setHostDuelOpen(true);
                            } else {
                              launchRematchRun();
                            }
                          } else {
                            openPaywall({ trigger: "host_duel" });
                          }
                        }}
                        className="block h-[44px] w-full cursor-pointer border-b-[3px] border-[#b81466] bg-[#ff2d8f] text-[12px] font-bold tracking-[0.06em] text-[#1a0836] uppercase transition-colors hover:bg-[#ff4fa3] lg:mx-auto lg:max-w-[420px]"
                      >
                        {hasPass
                          ? "CREATE 1V1 DUEL LINK >>"
                          : "UNLOCK 1V1 HOSTING >>"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (hasPass) {
                            setCustomDuelOpen(true);
                          } else {
                            openPaywall({ trigger: "custom_duel" });
                          }
                        }}
                        className="mt-2 block h-[44px] w-full cursor-pointer border border-b-2 border-[#5c3aa0] bg-[#231044] text-[12px] font-bold tracking-[0.06em] text-[#f3eaff] uppercase transition-colors hover:border-[#7d57c9] hover:bg-[#2d1656] lg:mx-auto lg:max-w-[420px]"
                      >
                        {hasPass
                          ? "BUILD CUSTOM PAIR DUEL >>"
                          : "BUILD CUSTOM PAIR DUEL (PRO) >>"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Quiet utility row inside expanded drawer */}
                <div className="mt-5 flex items-center justify-center gap-3 border-t border-[#2c1452] pt-3 text-[10px] text-[#9f8bc9]">
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    className="cursor-pointer hover:text-[#f3eaff]"
                  >
                    [ Fullscreen ]
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="cursor-pointer uppercase hover:text-[#FF4757]"
                  >
                    [ Reset Demo ]
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* iOS Fullscreen Add to Home Screen Tip Toast */}
      {iosFullscreenToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 border border-[#6b4fa8] bg-[#1a0b3c]/95 px-3.5 py-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)] backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-pixel text-[8px] text-[#ff2d8f] uppercase">
                FULLSCREEN TIP • IOS SAFARI
              </p>
              <p className="font-mono text-xs leading-snug text-[#f3eaff]">
                Tap <span className="font-bold text-[#ff2d8f]">Share</span> →{" "}
                <span className="font-bold">Add to Home Screen</span> for
                edge-to-edge arcade mode.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIosFullscreenToast(false)}
              className="font-mono text-xs text-[#cdbcf0] hover:text-[#f3eaff]"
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
        onPlayDuel={launchGhostDuel}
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
            className="pixel-card max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#4a2f86] pb-3">
              <h2
                id="restore-pass-title"
                className="font-pixel text-[9px] text-[#f3eaff] uppercase"
              >
                RESTORE VAULT KEY
              </h2>
              <button
                type="button"
                onClick={() => setRestoreOpen(false)}
                className="font-mono text-xs text-[#cdbcf0] hover:text-[#f3eaff]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 font-mono text-xs leading-relaxed text-[#cdbcf0]">
              Enter your minted Vault Key (e.g.{" "}
              <span className="font-bold text-[#f3eaff]">BRDG-7K92</span>) or
              demo key{" "}
              <span className="font-bold text-[#ff2d8f]">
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
                className="w-full border border-[#3c2270] bg-[#0b0516] px-3 py-2.5 font-mono text-base font-bold text-[#f3eaff] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#9f8bc9] focus:border-[#ff2d8f] focus:outline-none"
              />
              <button
                type="submit"
                className="btn-brass w-full py-2.5 font-pixel text-[9px] uppercase"
              >
                UNLOCK VAULT KEY
              </button>
            </form>

            {restoreMessage && (
              <p
                className={`mt-3 border px-3 py-2 font-mono text-[11px] leading-snug ${
                  restoreMessage.ok
                    ? "border-[#3df0b0] bg-[#3df0b0]/10 text-[#3df0b0]"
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
