"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  ActivePlayStage,
  type PlayMode,
  type RoundResult,
} from "@/components/ActivePlayStage";
import { RunVerdictScreen } from "@/components/RunVerdictScreen";
import {
  PaywallModal,
  type PaywallTrigger,
} from "@/components/PaywallModal";
import { CustomDuelModal } from "@/components/CustomDuelModal";
import { TelemetryDrawer } from "@/components/TelemetryDrawer";
import { SignalBridge, type BridgeState } from "@/components/SignalBridge";
import {
  BRIDGE_PACKS,
  BRIDGE_PAIRS,
  getPackById,
  getPairsByPack,
  type BridgePack,
  type BridgePair,
  type PackId,
} from "@/data/pairs";
import { recordSessionScore } from "@/data/percentiles";
import { SIGNAL_TIERS, SIGNAL_TIER_ORDER } from "@/lib/signals";
import { soundEngine } from "@/lib/sound";
import {
  DEMO_REVIEWER_KEY,
  isPassUnlocked,
  resetAllDemoStorage,
  validateAndRestoreVaultKey,
} from "@/lib/pass";
import { telemetry } from "@/lib/telemetry";

type ScreenMode = "splash" | "play" | "verdict";

function shufflePairs(list: BridgePair[]): BridgePair[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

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

  // App state
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [streak, setStreak] = useState(0);
  const [hasPass, setHasPass] = useState(false);

  const [screen, setScreen] = useState<ScreenMode>("splash");
  const [playMode, setPlayMode] = useState<PlayMode>("standard");
  const [activePack, setActivePack] = useState<BridgePack>(BRIDGE_PACKS[0]);
  const [activePairs, setActivePairs] = useState<BridgePair[]>(() =>
    getPairsByPack("daily")
  );
  const [runSessionKey, setRunSessionKey] = useState(0);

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
  const [paywallTrigger, setPaywallTrigger] =
    useState<PaywallTrigger>("general");
  const [paywallDeckName, setPaywallDeckName] = useState<string | undefined>(
    undefined
  );

  const [customDuelOpen, setCustomDuelOpen] = useState(false);

  // Hydrate persisted state from localStorage after mount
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
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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

  // Live animated hero preview cycle
  const [heroState, setHeroState] = useState<BridgeState>("connected");
  const [autoCycle, setAutoCycle] = useState(true);

  useEffect(() => {
    if (screen !== "splash" || !autoCycle) return;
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
  }, [screen, autoCycle]);

  const openPaywall = (trigger: PaywallTrigger, deckName?: string) => {
    setPaywallTrigger(trigger);
    setPaywallDeckName(deckName);
    setPaywallOpen(true);
  };

  const launchStandardPack = (packId: PackId) => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    const pack = getPackById(packId);
    setActivePack(pack);
    setActivePairs(getPairsByPack(pack.id));
    setPlayMode("standard");
    setRedeemIndex(null);
    setRunSessionKey((k) => k + 1);
    setScreen("play");
  };

  const launchEndlessRush = () => {
    soundEngine.unlock();
    soundEngine.setMuted(!soundEnabled);
    setActivePack({
      id: "daily",
      code: "INF-00",
      name: "ENDLESS RUSH",
      tagline: "Survive as many lateral spans as possible",
      locked: false,
      accentColor: "#A855F7",
    });
    setActivePairs(shufflePairs(BRIDGE_PAIRS));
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
      difficulty: 3,
      sampleGeniusAnswer: "",
      sampleGeniusWhy: "",
    };
    setActivePack({
      id: "daily",
      code: "1V1",
      name: `DUEL FROM ${fromName.toUpperCase()}`,
      tagline: "Custom head-to-head lateral duel",
      locked: false,
      accentColor: "#38BDF8",
    });
    setActivePairs([duelPair]);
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
        text: `Vault Key ${normalizedKey} verified! All Pass features are now unlocked.`,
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
        text: `Invalid key. Enter a minted BRDG-XXXX key or demo key ${DEMO_REVIEWER_KEY}.`,
      });
    }
  };

  const handleResetDemo = () => {
    soundEngine.stopRoundBeat();
    resetAllDemoStorage();
    telemetry.clear();
    setHasPass(false);
    setStreak(0);
    setSoundEnabled(true);
    soundEngine.setMuted(false);
    setVerdictResults([]);
    setRedeemIndex(null);
    setScreen("splash");
  };

  return (
    <div className="bg-signal-grid flex min-h-dvh flex-col">
      <AppHeader
        streak={streak}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onLogoClick={() => {
          soundEngine.stopRoundBeat();
          setScreen("splash");
        }}
        activePackCode={screen === "play" ? activePack.code : "DAY-01"}
      />

      {/* Desktop Live PostHog Telemetry Drawer */}
      <TelemetryDrawer onResetDemo={handleResetDemo} />

      {screen === "play" ? (
        <ActivePlayStage
          key={runSessionKey}
          pack={activePack}
          pairs={activePairs}
          playMode={playMode}
          hasPass={hasPass}
          onExit={() => {
            soundEngine.stopRoundBeat();
            setScreen(redeemIndex !== null ? "verdict" : "splash");
          }}
          onRunComplete={handleRunComplete}
          onRedeemComplete={handleRedeemComplete}
        />
      ) : screen === "verdict" ? (
        <RunVerdictScreen
          pack={activePack}
          results={verdictResults}
          streak={streak}
          hasPass={hasPass}
          onOpenPaywall={openPaywall}
          onRedeemSpan={handleRedeemSpan}
          onStartEndless={launchEndlessRush}
          onStartDeck={(packId) => launchStandardPack(packId)}
          onOpenCustomDuel={() => setCustomDuelOpen(true)}
          onPlayAgain={() => launchStandardPack("daily")}
          onResetDemo={handleResetDemo}
        />
      ) : (
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-between px-4 pt-4 pb-8 sm:pt-7">
          <div className="flex flex-col gap-4 sm:gap-5">
            {/* Custom 1v1 Duel Incoming URL Banner */}
            {hasCustomDuelUrl && customLeftParam && customRightParam && (
              <div className="rounded-sm border border-[#38BDF8]/70 bg-[#38BDF8]/12 p-3.5 shadow-[0_0_24px_-8px_rgba(56,189,248,0.45)]">
                <div className="flex items-center justify-between gap-2 font-mono">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.14em] text-[#38BDF8] uppercase">
                      ⚔️ CUSTOM 1v1 DUEL FROM {customFromParam.toUpperCase()}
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
                    className="shrink-0 rounded-sm bg-[#38BDF8] px-3 py-2 font-mono text-[11px] font-bold tracking-[0.12em] text-[#0B0D12] uppercase"
                  >
                    ACCEPT →
                  </button>
                </div>
              </div>
            )}

            {/* Challenge URL Banner (?challenge=name&score=pts&pack=id) */}
            {hasChallenge && (
              <div
                role="status"
                className="relative overflow-hidden rounded-sm border border-[#FFB800]/70 bg-[#FFB800]/12 px-3.5 py-2.5 shadow-[0_0_24px_-8px_rgba(255,184,0,0.45)]"
              >
                <div className="flex items-center justify-between gap-2 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#FFB800] shadow-[0_0_8px_#FFB800]" />
                    <span className="text-xs font-bold tracking-[0.12em] text-[#FFB800] uppercase sm:text-[13px]">
                      BEAT {challengeName?.toUpperCase()}&apos;S{" "}
                      {challengeScore}/500 RUN
                    </span>
                  </div>
                  <span className="shrink-0 rounded-sm border border-[#FFB800]/40 bg-[#0B0D12]/60 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-[#FFB800] uppercase">
                    {challengePack.code}
                  </span>
                </div>
              </div>
            )}

            {/* Top Signal Eyebrow */}
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-[#8892A8] uppercase">
              <span>DAILY LATERAL SIGNAL // 5 SPANS</span>
              <span className="text-[#00F59B]">
                {hasPass ? "PASS UNLOCKED ✦" : "ZERO-LOGIN"}
              </span>
            </div>

            {/* Live Animated Hero Card */}
            <section
              aria-label="Live Bridge Gameplay Preview"
              className="hardware-card relative rounded-sm px-3.5 pt-4 pb-3.5 sm:px-5 sm:pt-5 sm:pb-4"
            >
              <SignalBridge
                leftWord="BANANA"
                rightWord="NASA"
                state={heroState}
                bridgeWord={heroState === "broken" ? "YELLOW" : "RADIATION"}
                tier={heroState === "broken" ? "BROKEN" : "DEEP_CUT"}
                points={heroState === "broken" ? 0 : 90}
              />

              {/* Compact 6-Tier Signal Spectrum + State Preview Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#252B3B] pt-3">
                <div
                  className="flex items-center gap-1"
                  aria-label="Signal tier scale"
                >
                  {SIGNAL_TIER_ORDER.map((t) => {
                    const cfg = SIGNAL_TIERS[t];
                    const isHighlighted =
                      (heroState === "connected" && t === "DEEP_CUT") ||
                      (heroState === "broken" && t === "BROKEN");
                    return (
                      <span
                        key={t}
                        title={`${cfg.label} (${cfg.points} pts)`}
                        className="h-1.5 w-4 rounded-[1px] transition-all sm:w-5"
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
                  <span className="ml-1.5 font-mono text-[10px] tracking-[0.1em] text-[#8892A8]">
                    0→100 PTS
                  </span>
                </div>

                <div className="flex items-center gap-1 font-mono text-[9px] tracking-[0.12em]">
                  {(
                    [
                      { id: "idle", label: "WAIT" },
                      { id: "evaluating", label: "SCAN" },
                      { id: "connected", label: "90PT" },
                      { id: "broken", label: "SNAP" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAutoCycle(false);
                        setHeroState(item.id);
                      }}
                      className={`rounded-sm border px-1.5 py-0.5 uppercase transition-colors ${
                        heroState === item.id
                          ? "border-[#343D54] bg-[#1A202E] text-[#F4F6FA]"
                          : "border-transparent text-[#8892A8] hover:text-[#F4F6FA]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* One-Line Hook */}
            <p className="text-center font-sans text-[15px] font-medium leading-snug text-[#F4F6FA] sm:text-base">
              Connect two unrelated ideas in{" "}
              <span className="font-mono text-[#00F59B]">1–3 words</span>.
              Deeper links score higher.
            </p>

            {/* Primary CTA + Restore Pass */}
            <div className="flex flex-col items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => launchStandardPack("daily")}
                className="group relative flex w-full items-center justify-between rounded-sm border border-[#00F59B] bg-[#00F59B] px-4 py-3.5 font-mono text-xs font-bold tracking-[0.16em] text-[#0B0D12] uppercase shadow-[0_0_28px_-8px_rgba(0,245,155,0.6)] transition-all hover:brightness-110 active:scale-[0.99] sm:text-sm"
              >
                <span className="opacity-70">[</span>
                <span>START TODAY&apos;S 5 SPANS</span>
                <span className="transition-transform group-hover:translate-x-0.5">
                  → ]
                </span>
              </button>

              <div className="flex items-center gap-4">
                {!hasPass ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRestoreOpen(true);
                      setRestoreMessage(null);
                    }}
                    className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#8892A8] uppercase underline decoration-[#252B3B] underline-offset-4 transition-colors hover:text-[#F4F6FA] hover:decoration-[#8892A8]"
                  >
                    [ Restore Pass ]
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={launchEndlessRush}
                      className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#A855F7] uppercase hover:underline"
                    >
                      [ ♾️ Endless Rush ]
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomDuelOpen(true)}
                      className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#38BDF8] uppercase hover:underline"
                    >
                      [ ⚔️ Custom Duel ]
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Archive Decks Shelf */}
            <section
              aria-label="Archive Decks"
              className="mt-2 border-t border-[#252B3B] pt-4"
            >
              <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-[#8892A8] uppercase">
                <span>ARCHIVE DECKS • 20 PAIRS</span>
                <span>
                  {hasPass ? "ALL 4 DECKS UNLOCKED" : "4 PACKS LOCKED"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {BRIDGE_PACKS.filter((p) => p.locked).map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => {
                      if (hasPass) {
                        launchStandardPack(pack.id);
                      } else {
                        openPaywall("deck", pack.name);
                      }
                    }}
                    className="group flex flex-col justify-between rounded-sm border border-[#252B3B] bg-[#141822]/80 p-2.5 text-left transition-colors hover:border-[#343D54] hover:bg-[#141822]"
                  >
                    <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.14em] text-[#8892A8]">
                      <span>{pack.code}</span>
                      <span
                        className="inline-flex items-center gap-1"
                        style={{ color: pack.accentColor }}
                      >
                        {hasPass ? "PLAY →" : "🔒 LOCKED"}
                      </span>
                    </div>
                    <div className="mt-1.5 font-sans text-xs font-bold tracking-[0.04em] text-[#F4F6FA] uppercase">
                      {pack.name}
                    </div>
                    <div className="mt-0.5 line-clamp-1 font-mono text-[10px] text-[#8892A8]">
                      5 SPANS • 500 PTS
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Minimal Hardware Footer Telemetry + Reset Demo */}
          <footer className="mt-6 flex items-center justify-between border-t border-[#252B3B]/70 pt-3 font-mono text-[10px] tracking-[0.12em] text-[#8892A8]">
            <span>SWISS SIGNAL BOARD // V1.0</span>
            <button
              type="button"
              onClick={handleResetDemo}
              className="uppercase transition-colors hover:text-[#FF4757]"
            >
              [ Reset Demo ]
            </button>
          </footer>
        </main>
      )}

      {/* Screen 4: Accountless Option B Geo-PPP Paywall Modal */}
      <PaywallModal
        open={paywallOpen}
        trigger={paywallTrigger}
        deckName={paywallDeckName}
        onClose={() => setPaywallOpen(false)}
        onUnlocked={() => setHasPass(true)}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/80 px-4 backdrop-blur-sm"
          onClick={() => setRestoreOpen(false)}
        >
          <div
            className="hardware-card w-full max-w-sm rounded-sm p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#252B3B] pb-3">
              <h2
                id="restore-pass-title"
                className="font-mono text-xs font-bold tracking-[0.16em] text-[#F4F6FA] uppercase"
              >
                RESTORE VAULT KEY
              </h2>
              <button
                type="button"
                onClick={() => setRestoreOpen(false)}
                className="font-mono text-xs text-[#8892A8] hover:text-[#F4F6FA]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#8892A8]">
              Enter your minted Vault Key (e.g.{" "}
              <span className="font-mono text-[#F4F6FA]">BRDG-7K92</span>) or
              reviewer demo key{" "}
              <span className="font-mono text-[#00F59B]">
                {DEMO_REVIEWER_KEY}
              </span>{" "}
              to unlock instantly with zero login.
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
                className="w-full rounded-sm border border-[#252B3B] bg-[#0B0D12] px-3 py-2.5 font-mono text-base text-[#F4F6FA] uppercase placeholder:normal-case placeholder:text-[#8892A8]/60 focus:border-[#00F59B] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-sm bg-[#00F59B] py-2.5 font-mono text-xs font-bold tracking-[0.14em] text-[#0B0D12] uppercase transition-all hover:brightness-110"
              >
                UNLOCK VAULT KEY
              </button>
            </form>

            {restoreMessage && (
              <p
                className={`mt-3 rounded-sm border px-3 py-2 font-mono text-[11px] leading-snug ${
                  restoreMessage.ok
                    ? "border-[#00F59B]/50 bg-[#00F59B]/10 text-[#00F59B]"
                    : "border-[#FF4757]/50 bg-[#FF4757]/10 text-[#FF4757]"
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
