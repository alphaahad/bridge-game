"use client";

import React, { useMemo, useState } from "react";
import {
  buildDuelPayloadFromResults,
  encodeDuelPayload,
  getSavedHostName,
  saveHostName,
  type DuelPayload,
} from "@/lib/duel";
import type { RoundResult } from "@/components/ActivePlayStage";
import type { ThemeCategoryId } from "@/lib/themes";
import { SIGNAL_TIERS } from "@/lib/signals";
import { telemetry } from "@/lib/telemetry";

interface HostDuelModalProps {
  open: boolean;
  category: ThemeCategoryId;
  results: RoundResult[];
  onClose: () => void;
  onPreviewAsGuest?: (payload: DuelPayload) => void;
}

export function HostDuelModal({
  open,
  category,
  results,
  onClose,
  onPreviewAsGuest,
}: HostDuelModalProps) {
  const [hostName, setHostName] = useState<string>(() => getSavedHostName());
  const [copied, setCopied] = useState(false);

  const duelPayload = useMemo(
    () => buildDuelPayloadFromResults(hostName || "PLAYER", category, results),
    [hostName, category, results]
  );

  const duelUrl = useMemo(() => {
    const encoded = encodeDuelPayload(duelPayload);
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://build-your-bridge.vercel.app";
    return `${origin}/?duel=${encoded}`;
  }, [duelPayload]);

  const totalHostScore = useMemo(
    () => duelPayload.spans.reduce((s, sp) => s + sp.hostScore, 0),
    [duelPayload.spans]
  );

  if (!open) return null;

  const handleCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = hostName.trim().toUpperCase() || "PLAYER";
    saveHostName(cleaned);
    try {
      await navigator.clipboard.writeText(duelUrl);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
    telemetry.track("duel_link_created", {
      hostName: cleaned,
      category,
      spanCount: duelPayload.spans.length,
      hostTotalScore: totalHostScore,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-duel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 py-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="pixel-card max-h-[90dvh] w-full max-w-md overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#36322D] pb-3">
          <h2
            id="host-duel-title"
            className="font-pixel text-[9px] text-[#F2EDE4] uppercase"
          >
            ⚔️ CHALLENGE A FRIEND (1v1)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-xs text-[#9C968C] hover:text-[#F2EDE4]"
            aria-label="Close host duel modal"
          >
            ✕
          </button>
        </div>

        <p className="mt-3 font-mono text-xs leading-relaxed text-[#9C968C]">
          Your 5 rounds ({totalHostScore} pts) are encoded right into the link.
          Your friend plays{" "}
          <span className="font-bold text-[#F2EDE4]">100% FREE</span> against
          your hidden ghost bridges!
        </p>

        {/* Compact encoded 5-round preview */}
        <div className="mt-3 space-y-1 border border-[#302C28] bg-[#191715] p-2.5 font-mono text-[10px]">
          {duelPayload.spans.map((sp, i) => (
            <div
              key={`${sp.left}-${sp.right}-${i}`}
              className="flex items-center justify-between gap-2"
            >
              <span className="truncate text-[#F2EDE4]">
                {i + 1}. {sp.left} ↔ {sp.right}
              </span>
              <span
                className="shrink-0 font-bold"
                style={{ color: SIGNAL_TIERS[sp.hostTier].color }}
              >
                {sp.hostScore} PTS
              </span>
            </div>
          ))}
        </div>

        <form onSubmit={handleCopy} className="mt-3.5 space-y-3">
          <div>
            <label
              htmlFor="host-duel-name"
              className="mb-1 block font-pixel text-[8px] text-[#9C968C] uppercase"
            >
              YOUR HOST CALLSIGN
            </label>
            <input
              id="host-duel-name"
              type="text"
              maxLength={18}
              value={hostName}
              onChange={(e) => {
                setHostName(e.target.value);
                setCopied(false);
              }}
              placeholder="ENTER YOUR NAME"
              className="w-full border border-[#302C28] bg-[#191715] px-3 py-2 font-mono text-base font-bold text-[#F2EDE4] uppercase placeholder:normal-case placeholder:font-normal placeholder:text-[#6E6961] focus:border-[#E0AF4B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="btn-brass w-full py-3 font-pixel text-[9px] uppercase"
          >
            {copied ? "1v1 DUEL LINK COPIED ✓" : "[ COPY 1v1 DUEL LINK ]"}
          </button>
        </form>

        <div className="mt-3 border border-[#302C28] bg-[#191715] p-2.5">
          <p className="line-clamp-2 break-all font-mono text-[10px] text-[#9C968C]">
            {duelUrl}
          </p>
        </div>

        {onPreviewAsGuest && (
          <button
            type="button"
            onClick={() => {
              saveHostName(hostName.trim().toUpperCase() || "PLAYER");
              onClose();
              onPreviewAsGuest(duelPayload);
            }}
            className="btn-stone mt-3 w-full py-2 font-mono text-[11px] font-bold uppercase"
          >
            [ PREVIEW AS GUEST &gt;&gt; ]
          </button>
        )}
      </div>
    </div>
  );
}
