"use client";

import React, { useEffect, useRef, useState } from "react";
import { SignalBridge } from "@/components/SignalBridge";
import { SIGNAL_TIERS, type SignalTier } from "@/lib/signals";
import { soundEngine } from "@/lib/sound";
import { telemetry } from "@/lib/telemetry";

interface WarmupScreenProps {
  onStartDaily: () => void;
  onBackHome: () => void;
}

interface WarmupEval {
  score: 15 | 40 | 90;
  tier: SignalTier;
  feedback: string;
}

const DEEP_CUT_KEYWORDS = [
  "nocturnal",
  "echolocation",
  "gothic",
  "dracula",
  "bruce",
  "blood",
  "transylvania",
  "superstition",
  "sonar",
  "fang",
  "fangs",
  "immortal",
  "alkali",
  "creature of the night",
];

const SOLID_KEYWORDS = [
  "bat",
  "bats",
  "night",
  "dark",
  "darkness",
  "cape",
  "black",
  "cave",
  "wings",
  "flying",
  "fly",
  "midnight",
  "moon",
];

const SURFACE_KEYWORDS = ["gotham", "mask", "scary", "shadow", "shadows", "evil", "hero", "spooky"];

function evaluateWarmupLocal(raw: string): WarmupEval {
  const norm = raw.trim().toLowerCase();

  if (DEEP_CUT_KEYWORDS.some((kw) => norm.includes(kw))) {
    return {
      score: 90,
      tier: "DEEP_CUT",
      feedback: `"${raw.trim().toUpperCase()}" — sharp lateral leap! You already think like a pro.`,
    };
  }
  if (SURFACE_KEYWORDS.some((kw) => norm === kw || norm.includes(kw))) {
    return {
      score: 15,
      tier: "SURFACE",
      feedback: `"${raw.trim().toUpperCase()}" connects both — valid link, just on the surface.`,
    };
  }
  if (SOLID_KEYWORDS.some((kw) => norm.includes(kw))) {
    return {
      score: 40,
      tier: "SOLID",
      feedback: `"${raw.trim().toUpperCase()}" — clean, instant connection across both icons!`,
    };
  }
  return {
    score: 40,
    tier: "SOLID",
    feedback: `"${raw.trim().toUpperCase()}" — nice lateral angle linking Batman and Vampire!`,
  };
}

export function WarmupScreen({
  onStartDaily,
  onBackHome,
}: WarmupScreenProps) {
  const [inputValue, setInputValue] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [result, setResult] = useState<{
    word: string;
    evalData: WarmupEval;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const revealTsRef = useRef<number>(0);

  useEffect(() => {
    telemetry.track("optional_practice_started", { pair: "BATMAN|VAMPIRE" });
    const t = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(t);
  }, []);

  // Desktop speedflow: press Enter after practice reveal to launch Round 1
  useEffect(() => {
    if (!result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      if (Date.now() - revealTsRef.current < 260) return;
      e.preventDefault();
      soundEngine.unlock();
      onStartDaily();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [result, onStartDaily]);

  const handleFocusInput = () => {
    if (!result) {
      inputRef.current?.focus();
    }
  };

  const handleHintTap = (word: string) => {
    soundEngine.unlock();
    soundEngine.playKeyClick();
    setInputValue(word);
    setValidationError(null);
    telemetry.track("onboarding_hint_tapped", { hint: word });
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (result) return;
    soundEngine.unlock();

    const trimmed = inputValue.trim();
    if (!trimmed) {
      setValidationError("Type 1–3 words — or tap BATS / NIGHT below!");
      setShakeKey((k) => k + 1);
      soundEngine.playValidationError();
      return;
    }

    const lower = trimmed.toLowerCase();
    if (/\b(batman|vampire)\b/.test(lower)) {
      setValidationError("Can't reuse BATMAN or VAMPIRE — try BATS or NIGHT!");
      setShakeKey((k) => k + 1);
      soundEngine.playValidationError();
      return;
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length > 4) {
      setValidationError("Keep it punchy — 1 to 3 words!");
      setShakeKey((k) => k + 1);
      soundEngine.playValidationError();
      return;
    }

    const evalData = evaluateWarmupLocal(trimmed);
    setValidationError(null);
    revealTsRef.current = Date.now();
    setResult({ word: trimmed.toUpperCase(), evalData });
    soundEngine.playTierReveal(evalData.tier);
    telemetry.track("optional_practice_completed", {
      answer: trimmed.toUpperCase(),
      score: evalData.score,
      tier: evalData.tier,
    });
  };

  const handleBackClick = () => {
    soundEngine.unlock();
    onBackHome();
  };

  const tierCfg = result ? SIGNAL_TIERS[result.evalData.tier] : null;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-start px-3 pt-3 pb-6 sm:px-4 sm:pt-5 lg:max-w-[680px] lg:pt-8 xl:max-w-[720px]">
      <div className="flex flex-col gap-3">
        {/* Top Plain-English Banner + Subtle Corner Skip */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 border border-[#4D2480] bg-[#2B124C] px-3 py-2">
            <p className="font-mono text-xs font-bold leading-snug text-[#F8F5FF] sm:text-sm">
              <span className="text-[#FF2E93]">HOW TO PLAY:</span> Type 1–3
              words that connect BOTH.
            </p>
          </div>
          {!result && (
            <button
              type="button"
              onClick={handleBackClick}
              className="shrink-0 self-center px-2 py-1 font-mono text-xs font-bold text-[#C4B5DC] transition-colors hover:text-[#F8F5FF]"
            >
              ← Back
            </button>
          )}
        </div>

        {/* Interactive Center Bridge Card (Tap anywhere to focus input) */}
        <div
          onClick={handleFocusInput}
          className="pixel-card cursor-pointer px-3 py-3 sm:px-5 sm:py-4"
        >
          <SignalBridge
            leftWord="BATMAN"
            rightWord="VAMPIRE"
            state={result ? "connected" : "idle"}
            idlePrompt="TYPE LINK"
            bridgeWord={result?.word}
            tier={result?.evalData.tier ?? "SOLID"}
            points={result?.evalData.score}
            compact
            onClick={handleFocusInput}
          />
        </div>

        {/* Input + Gold CONNECT >> CTA OR Instant Teaching Card */}
        {!result ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <div
              key={shakeKey}
              className={`flex items-stretch gap-2 ${
                validationError ? "animate-bridge-shake" : ""
              }`}
            >
              <input
                ref={inputRef}
                type="text"
                inputMode="text"
                maxLength={36}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                value={inputValue}
                onChange={(e) => {
                  const next = e.target.value;
                  if (next.length > inputValue.length) {
                    soundEngine.playKeyClick();
                  }
                  setInputValue(next);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g. Bats, Night"
                aria-label="Type 1 to 3 words connecting Batman and Vampire"
                className={`min-w-0 flex-1 border bg-[#130722] px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.04em] text-[#F8F5FF] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#9B87BC] focus:outline-none ${
                  validationError
                    ? "border-[#FF4757] focus:border-[#FF4757]"
                    : "border-[#3D1A69] focus:border-[#FF2E93]"
                }`}
              />
              <button
                type="submit"
                className="btn-brass shrink-0 px-3.5 font-pixel text-[9px] uppercase"
              >
                CONNECT &gt;&gt;
              </button>
            </div>

            {validationError ? (
              <p role="alert" className="px-0.5 font-mono text-xs font-bold text-[#FF4757]">
                ⚠ {validationError}
              </p>
            ) : (
              /* Zero-Stuck Hint Chips (Quiet Stone) */
              <div className="flex flex-wrap items-center gap-2 px-0.5 font-mono text-xs">
                <span className="text-[#C4B5DC]">Stuck? Try:</span>
                {["BATS", "NIGHT"].map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => handleHintTap(hint)}
                    className="btn-stone px-2.5 py-1 text-[11px] font-bold"
                  >
                    {hint}
                  </button>
                ))}
              </div>
            )}
          </form>
        ) : (
          tierCfg && (
            <div className="pixel-card flex flex-col gap-3 p-4">
              {/* Awarded Tier Badge */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 border px-2.5 py-1 font-pixel text-[9px] uppercase"
                  style={{
                    color: tierCfg.color,
                    borderColor: tierCfg.color,
                    backgroundColor: tierCfg.bgTint,
                  }}
                >
                  {result.evalData.score} PTS — {tierCfg.label}!
                </span>
                <span className="font-mono text-[10px] font-bold text-[#C4B5DC] uppercase">
                  WARM-UP CLEARED ✓
                </span>
              </div>

              {/* 2-Line Teaching Card */}
              <div className="space-y-1.5 font-mono text-xs leading-relaxed sm:text-sm">
                <p className="font-bold text-[#F8F5FF]">
                  {result.evalData.feedback}
                </p>
                <p className="text-[#C4B5DC]">
                  Obvious links ={" "}
                  <span className="font-bold text-[#F8F5FF]">15–40 pts</span>.
                  Clever leaps like{" "}
                  <span className="font-bold text-[#FFB800]">
                    &apos;NOCTURNAL&apos;
                  </span>{" "}
                  ={" "}
                  <span className="font-bold text-[#00F59B]">90–100 pts</span>.
                  Ready for the 25s clock?
                </p>
              </div>

              {/* Explicit User Choice: Start Daily OR Back to Home */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    onStartDaily();
                  }}
                  className="btn-brass flex w-full items-center justify-between px-4 py-3.5 font-pixel text-[10px] uppercase sm:text-xs"
                >
                  <span className="inline-flex items-center gap-2">
                    <svg
                      width="9"
                      height="11"
                      viewBox="0 0 11 13"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <polygon points="0,0 11,6.5 0,13" />
                    </svg>
                    <span>PLAY TODAY&apos;S 5 ROUNDS</span>
                  </span>
                  <span>&gt;&gt;</span>
                </button>

                <button
                  type="button"
                  onClick={handleBackClick}
                  className="btn-stone flex w-full items-center justify-center px-4 py-2.5 font-pixel text-[8px] uppercase sm:text-[9px]"
                >
                  <span>&lt;&lt; BACK TO HOME</span>
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </main>
  );
}
