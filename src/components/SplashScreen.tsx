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

const EXAMPLE_LADDER = [
  {
    word: '"FOOD"',
    points: "15 PTS",
    note: "Surface — too obvious",
    color: "#94A3B8",
  },
  {
    word: '"SPACE MONKEYS"',
    points: "70 PTS",
    note: "Sharp — clever pull",
    color: "#E9D5FF",
    borderColor: "#E9D5FF",
  },
  {
    word: '"POTASSIUM-40"',
    points: "100 PTS",
    note: "Genius — deep cut",
    color: "#00F59B",
  },
] as const;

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

  // Hydrate persisted state from localStorage after mount (NEVER auto-redirect away from Home)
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
      } catch {
        // ignore storage errors
      }
      telemetry.track("home_viewed", {
        hasIncomingDuel: Boolean(urlDuelPayload),
      });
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

  // Gently highlight one row of the read-only EXAMPLE ladder every 2.5s
  const [activeExampleIdx, setActiveExampleIdx] = useState(2);

  useEffect(() => {
    if (screen !== "splash") return;
    const interval = window.setInterval(() => {
      setActiveExampleIdx((i) => (i + 1) % EXAMPLE_LADDER.length);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [screen]);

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
    setScreen("splash");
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
          onStartDaily={() => {
            telemetry.track("home_play_clicked", { source: "optional_practice" });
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
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-between px-3 pt-4 pb-8 sm:px-4 sm:pt-6">
          <div className="flex flex-col gap-4">
            {/* GUEST-PLAYS-FREE 1v1 GHOST DUEL CHALLENGE SPLASH (?duel=...) */}
            {incomingDuel && (
              <section
                aria-label="Incoming 1v1 Ghost Duel Challenge"
                className="pixel-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="border border-[#4D2480] bg-[#130722] px-2 py-0.5 font-pixel text-[7px] text-[#00F59B] uppercase sm:text-[8px]">
                    GUEST PASS: FREE TO PLAY
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[#C4B5DC]">
                    {incomingDuel.spans.length}{" "}
                    {incomingDuel.spans.length === 1 ? "ROUND" : "ROUNDS"}
                  </span>
                </div>

                <h1 className="mt-3 font-pixel text-[10px] leading-relaxed text-[#F8F5FF] uppercase sm:text-xs">
                  ⚔️ {incomingDuel.hostName} CHALLENGED YOU TO A 1v1 DUEL
                </h1>
                <p className="mt-1.5 font-mono text-xs text-[#C4B5DC]">
                  Play the exact same {incomingDuel.spans.length}{" "}
                  {incomingDuel.spans.length === 1 ? "round" : "rounds"} blind —
                  each reveal flips open {incomingDuel.hostName}&apos;s hidden
                  ghost bridge!
                </p>

                <button
                  type="button"
                  onClick={() => launchGhostDuel(incomingDuel)}
                  className="btn-brass mt-3.5 flex w-full items-center justify-between px-4 py-3 font-pixel text-[9px] uppercase sm:text-[10px]"
                >
                  <span>
                    ▶ ACCEPT DUEL ({incomingDuel.spans.length}{" "}
                    {incomingDuel.spans.length === 1 ? "ROUND" : "ROUNDS"})
                  </span>
                  <span>&gt;&gt;</span>
                </button>
              </section>
            )}

            {/* Custom 1v1 Duel Incoming URL Banner */}
            {hasCustomDuelUrl && customLeftParam && customRightParam && (
              <div className="pixel-card p-3.5">
                <div className="flex items-center justify-between gap-2 font-mono">
                  <div>
                    <p className="font-pixel text-[8px] text-[#C4B5DC] uppercase">
                      ⚔️ 1v1 DUEL FROM {customFromParam.toUpperCase()}
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#F8F5FF]">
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
                    className="btn-brass shrink-0 px-3 py-2 font-pixel text-[8px] uppercase"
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
                className="pixel-card px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 bg-[#FF2E93]" />
                    <span className="font-pixel text-[8px] text-[#F8F5FF] uppercase sm:text-[9px]">
                      BEAT {challengeName?.toUpperCase()}&apos;S{" "}
                      {challengeScore}/500 RUN
                    </span>
                  </div>
                  <span className="shrink-0 border border-[#4D2480] bg-[#130722] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C4B5DC]">
                    {challengePack.code}
                  </span>
                </div>
              </div>
            )}

            {/* HERO PITCH */}
            <header className="space-y-1.5 text-center">
              <h1 className="font-pixel text-[11px] leading-relaxed text-[#F8F5FF] uppercase sm:text-[13px]">
                CONNECT TWO RANDOM IDEAS.
              </h1>
              <p className="mx-auto max-w-md font-mono text-xs leading-snug text-[#C4B5DC] sm:text-[13px]">
                Type 1–3 words that link both. Obvious links score low—clever
                leaps score 100.
              </p>
            </header>

            {/* READ-ONLY EXAMPLE SCORING CARD (Zero false input affordance) */}
            <section
              aria-label="Scoring Example"
              className="pixel-card p-3.5 sm:p-4"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="border border-[#3D1A69] bg-[#130722] px-1.5 py-0.5 font-pixel text-[7px] text-[#C4B5DC] uppercase">
                  EXAMPLE
                </span>
                <span className="font-mono text-[10px] text-[#9B87BC]">
                  DEPTH = HIGHER SCORE
                </span>
              </div>

              {/* Compact Mini Pixel Bridge Diagram: BANANA ↔ NASA */}
              <div className="mb-3 grid grid-cols-[minmax(0,1fr)_minmax(56px,0.7fr)_minmax(0,1fr)] items-center">
                <div className="border border-[#3D1A69] bg-[#130722] py-2 text-center font-mono text-xs font-bold text-[#F8F5FF] sm:text-sm">
                  BANANA
                </div>
                <div className="relative flex items-center justify-center px-1">
                  <div className="h-[2px] w-full bg-[#4D2480]" />
                  <span
                    className="absolute h-2 w-2 transition-colors duration-300"
                    style={{
                      backgroundColor: EXAMPLE_LADDER[activeExampleIdx].color,
                    }}
                  />
                </div>
                <div className="border border-[#3D1A69] bg-[#130722] py-2 text-center font-mono text-xs font-bold text-[#F8F5FF] sm:text-sm">
                  NASA
                </div>
              </div>

              {/* 3 Crisp Read-Only Tier Rows (Gently highlights 1 row every 2.5s) */}
              <div className="space-y-1.5">
                {EXAMPLE_LADDER.map((row, idx) => {
                  const isActive = idx === activeExampleIdx;
                  return (
                    <div
                      key={row.word}
                      className="flex items-center justify-between gap-2 border px-2.5 py-1.5 font-mono text-[11px] transition-colors duration-300 sm:text-xs"
                      style={{
                        backgroundColor: isActive ? "#36175E" : "#130722",
                        borderColor: isActive ? row.color : "#3D1A69",
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-bold text-[#F8F5FF]">
                          {row.word}
                        </span>
                        <span className="ml-1.5 hidden text-[10px] text-[#C4B5DC] sm:inline">
                          — {row.note}
                        </span>
                        <span className="block text-[10px] text-[#C4B5DC] sm:hidden">
                          {row.note}
                        </span>
                      </div>
                      <span
                        className="shrink-0 whitespace-nowrap font-pixel text-[8px]"
                        style={{ color: row.color }}
                      >
                        {row.points}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ONE UNMISTAKABLE MATTE BRASS PRIMARY CTA + METADATA */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  telemetry.track("home_play_clicked", { source: "primary_cta" });
                  launchDeck("daily");
                }}
                className={
                  incomingDuel || hasCustomDuelUrl
                    ? "btn-stone flex w-full items-center justify-between px-4 py-3.5 font-pixel text-[10px] uppercase sm:text-xs"
                    : "btn-brass flex w-full items-center justify-between px-4 py-3.5 font-pixel text-[10px] uppercase sm:text-xs"
                }
              >
                <span>▶ PLAY TODAY&apos;S 5 ROUNDS</span>
                <span>&gt;&gt;</span>
              </button>

              <p className="text-center font-mono text-[11px] text-[#C4B5DC]">
                Free • No login • 25s/round • Live AI Judge
              </p>
            </div>

            {/* BELOW-THE-CTA VALUE PROP PREVIEW ("ALSO IN BRIDGE" 3-ITEM STRIP) */}
            <section
              aria-label="Also in BRIDGE"
              className="border-t border-[#4D2480] pt-3.5"
            >
              <p className="mb-2 font-pixel text-[7px] text-[#C4B5DC] uppercase sm:text-[8px]">
                ALSO IN BRIDGE
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    telemetry.track("home_mode_preview_clicked", {
                      mode: "endless",
                      hasPass,
                    });
                    if (hasPass) {
                      launchEndlessRush();
                    } else {
                      openPaywall({ trigger: "endless" });
                    }
                  }}
                  className="btn-stone flex flex-col items-start justify-between p-2.5 text-left"
                >
                  <div className="flex w-full items-center justify-between gap-1 font-mono text-[10px] text-[#C4B5DC]">
                    <span>∞</span>
                    {!hasPass && <span className="text-[9px]">🔒</span>}
                  </div>
                  <span className="mt-1 font-pixel text-[7px] leading-snug text-[#F8F5FF] uppercase">
                    ENDLESS RUSH
                  </span>
                  <span className="mt-0.5 font-mono text-[9px] text-[#C4B5DC]">
                    126K+ pairs
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    telemetry.track("home_mode_preview_clicked", {
                      mode: "cartridges",
                      hasPass,
                    });
                    if (hasPass) {
                      launchDeck("tech");
                    } else {
                      openPaywall({
                        trigger: "deck",
                        deckId: "tech",
                        deckName: "TECH & AI",
                      });
                    }
                  }}
                  className="btn-stone flex flex-col items-start justify-between p-2.5 text-left"
                >
                  <div className="flex w-full items-center justify-between gap-1 font-mono text-[10px] text-[#C4B5DC]">
                    <span>🃏</span>
                    {!hasPass && <span className="text-[9px]">🔒</span>}
                  </div>
                  <span className="mt-1 font-pixel text-[7px] leading-snug text-[#F8F5FF] uppercase">
                    6 CARTRIDGES
                  </span>
                  <span className="mt-0.5 font-mono text-[9px] text-[#C4B5DC]">
                    Tech, Pop, Chaos
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    telemetry.track("home_mode_preview_clicked", {
                      mode: "duels",
                      hasPass,
                    });
                    if (hasPass) {
                      setCustomDuelOpen(true);
                    } else {
                      openPaywall({ trigger: "host_duel" });
                    }
                  }}
                  className="btn-stone flex flex-col items-start justify-between p-2.5 text-left"
                >
                  <div className="flex w-full items-center justify-between gap-1 font-mono text-[10px] text-[#C4B5DC]">
                    <span>⚔️</span>
                    {!hasPass && <span className="text-[9px]">🔒</span>}
                  </div>
                  <span className="mt-1 font-pixel text-[7px] leading-snug text-[#F8F5FF] uppercase">
                    1v1 DUELS
                  </span>
                  <span className="mt-0.5 font-mono text-[9px] text-[#C4B5DC]">
                    Challenge friends
                  </span>
                </button>
              </div>
            </section>

            {/* 6 Category Cartridges Shelf (below fold for direct exploration) */}
            <section
              aria-label="Category Cartridges"
              className="border-t border-[#4D2480] pt-3.5"
            >
              <div className="mb-2 flex items-center justify-between font-pixel text-[7px] text-[#C4B5DC] uppercase sm:text-[8px]">
                <span>6 CATEGORY CARTRIDGES</span>
                <span className="text-[#9B87BC]">126K+ PAIRS</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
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
                      className="relative flex flex-col justify-between overflow-hidden border border-[#3D1A69] bg-[#2B124C] p-2.5 text-left transition-colors hover:border-[#6A32AD] hover:bg-[#36175E]"
                    >
                      <span
                        className="absolute top-0 right-0 left-0 h-[3px]"
                        style={{ backgroundColor: theme.accent }}
                      />
                      <div className="mt-1.5 flex w-full items-center justify-between gap-2 font-mono text-[10px] text-[#C4B5DC]">
                        <span className="shrink-0 font-bold">{cart.code}</span>
                        <span className="shrink-0 font-bold text-[#F8F5FF]">
                          {isLocked ? "🔒" : "PLAY >>"}
                        </span>
                      </div>
                      <div className="mt-1.5 font-pixel text-[8px] leading-relaxed text-[#F8F5FF] uppercase">
                        {cart.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[#9B87BC]">
                        {cart.comboLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Quiet Bottom Footer Row: Optional Practice, Restore Pass, Fullscreen, Reset Demo */}
          <footer className="mt-6 flex flex-col items-center gap-2 border-t border-[#4D2480] pt-3.5 font-mono text-[11px] text-[#C4B5DC]">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTheme("daily");
                  setScreen("warmup");
                }}
                className="font-bold hover:text-[#FF2E93]"
              >
                [ Try 1 Practice Question ]
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestoreOpen(true);
                  setRestoreMessage(null);
                }}
                className="font-bold hover:text-[#F8F5FF]"
              >
                [ Restore Pass ]
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="font-bold hover:text-[#F8F5FF]"
              >
                [ Fullscreen ]
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="text-[10px] font-bold uppercase text-[#9B87BC] transition-colors hover:text-[#FF4757]"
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
          className="fixed top-16 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 border border-[#6A32AD] bg-[#2B124C]/95 px-3.5 py-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)] backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-pixel text-[8px] text-[#FF2E93] uppercase">
                FULLSCREEN TIP • IOS SAFARI
              </p>
              <p className="font-mono text-xs leading-snug text-[#F8F5FF]">
                Tap <span className="font-bold text-[#FF2E93]">Share</span> →{" "}
                <span className="font-bold">Add to Home Screen</span> for
                edge-to-edge arcade mode.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIosFullscreenToast(false)}
              className="font-mono text-xs text-[#C4B5DC] hover:text-[#F8F5FF]"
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
            className="pixel-card max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#4D2480] pb-3">
              <h2
                id="restore-pass-title"
                className="font-pixel text-[9px] text-[#F8F5FF] uppercase"
              >
                RESTORE VAULT KEY
              </h2>
              <button
                type="button"
                onClick={() => setRestoreOpen(false)}
                className="font-mono text-xs text-[#C4B5DC] hover:text-[#F8F5FF]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 font-mono text-xs leading-relaxed text-[#C4B5DC]">
              Enter your minted Vault Key (e.g.{" "}
              <span className="font-bold text-[#F8F5FF]">BRDG-7K92</span>) or
              demo key{" "}
              <span className="font-bold text-[#FF2E93]">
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
                className="w-full border border-[#3D1A69] bg-[#130722] px-3 py-2.5 font-mono text-base font-bold text-[#F8F5FF] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#9B87BC] focus:border-[#FF2E93] focus:outline-none"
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
