"use client";

import React, { useEffect, useRef, useState } from "react";
import { SignalBridge } from "@/components/SignalBridge";
import { SIGNAL_TIERS, type SignalTier } from "@/lib/signals";
import { soundEngine } from "@/lib/sound";
import { telemetry } from "@/lib/telemetry";

interface WarmupScreenProps {
  onComplete: () => void;
  onSkip: () => void;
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

export function WarmupScreen({ onComplete, onSkip }: WarmupScreenProps) {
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
    telemetry.track("onboarding_started", { pair: "BATMAN|VAMPIRE" });
    const t = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(t);
  }, []);

  // Desktop speedflow: press Enter after warm-up reveal to launch Round 1
  useEffect(() => {
    if (!result) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      if (Date.now() - revealTsRef.current < 260) return;
      e.preventDefault();
      soundEngine.unlock();
      onComplete();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [result, onComplete]);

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
    telemetry.track("onboarding_completed", {
      answer: trimmed.toUpperCase(),
      score: evalData.score,
      tier: evalData.tier,
    });
  };

  const handleSkipClick = () => {
    soundEngine.unlock();
    telemetry.track("onboarding_skipped", {});
    onSkip();
  };

  const tierCfg = result ? SIGNAL_TIERS[result.evalData.tier] : null;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-start px-3 pt-3 pb-6 sm:px-4 sm:pt-5">
      <div className="flex flex-col gap-3">
        {/* Top Plain-English Banner + Subtle Corner Skip */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 border-2 border-[#F4C95D]/70 bg-[#F4C95D]/12 px-3 py-2">
            <p className="font-mono text-xs font-bold leading-snug text-[#F4F6FA] sm:text-sm">
              <span className="text-[#F4C95D]">HOW TO PLAY:</span> Type 1–3
              words that connect BOTH.
            </p>
          </div>
          {!result && (
            <button
              type="button"
              onClick={handleSkipClick}
              className="shrink-0 self-center px-2 py-1 font-mono text-xs font-bold text-[#9BB0A8] transition-colors hover:text-[#F4F6FA]"
            >
              Skip &gt;&gt;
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
            idlePrompt="[ TYPE YOUR LINK ]"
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
                placeholder="e.g. Bats, Night..."
                aria-label="Type 1 to 3 words connecting Batman and Vampire"
                className={`min-w-0 flex-1 border-2 bg-[#07120F] px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.04em] text-[#F4F6FA] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#9BB0A8]/70 focus:outline-none ${
                  validationError
                    ? "border-[#FF4757] focus:border-[#FF4757]"
                    : "border-[var(--theme-border)] focus:border-[#F4C95D]"
                }`}
              />
              <button
                type="submit"
                className="pixel-btn shrink-0 border-[#F4C95D] bg-[#F4C95D] px-3.5 font-pixel text-[9px] text-[#081210] uppercase"
              >
                CONNECT &gt;&gt;
              </button>
            </div>

            {validationError ? (
              <p role="alert" className="px-0.5 font-mono text-xs font-bold text-[#FF4757]">
                ⚠ {validationError}
              </p>
            ) : (
              /* Zero-Stuck Hint Chips */
              <div className="flex flex-wrap items-center gap-2 px-0.5 font-mono text-xs">
                <span className="text-[#9BB0A8]">Stuck? Try:</span>
                {["BATS", "NIGHT"].map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => handleHintTap(hint)}
                    className="border-2 border-[var(--theme-border)] bg-[#081210] px-2.5 py-1 text-[11px] font-bold text-[#F4C95D] transition-colors hover:border-[#F4C95D]"
                  >
                    [ {hint} ]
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
                  className="inline-flex items-center gap-1.5 border-2 px-2.5 py-1 font-pixel text-[9px] uppercase"
                  style={{
                    color: tierCfg.color,
                    borderColor: tierCfg.color,
                    backgroundColor: tierCfg.bgTint,
                  }}
                >
                  {result.evalData.score} PTS — {tierCfg.label}!
                </span>
                <span className="font-mono text-[10px] font-bold text-[#00F59B] uppercase">
                  WARM-UP CLEARED ✓
                </span>
              </div>

              {/* 2-Line Teaching Card */}
              <div className="space-y-1.5 font-mono text-xs leading-relaxed sm:text-sm">
                <p className="font-bold text-[#F4F6FA]">
                  {result.evalData.feedback}
                </p>
                <p className="text-[#9BB0A8]">
                  Obvious links ={" "}
                  <span className="font-bold text-[#F4F6FA]">15–40 pts</span>.
                  Clever leaps like{" "}
                  <span className="font-bold text-[#FFB800]">
                    &apos;NOCTURNAL&apos;
                  </span>{" "}
                  ={" "}
                  <span className="font-bold text-[#00F59B]">90–100 pts</span>.
                  Ready for the 25s clock?
                </p>
              </div>

              {/* Massive Gold Primary CTA */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  onComplete();
                }}
                className="pixel-btn flex w-full items-center justify-between border-[#F4C95D] bg-[#F4C95D] px-4 py-3.5 font-pixel text-[10px] text-[#081210] uppercase sm:text-xs"
              >
                <span>▶ PLAY TODAY&apos;S 5 ROUNDS</span>
                <span>&gt;&gt;</span>
              </button>
            </div>
          )
        )}
      </div>
    </main>
  );
}
