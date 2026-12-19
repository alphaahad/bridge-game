"use client";

import React, { useState } from "react";
import { telemetry } from "@/lib/telemetry";

interface CustomDuelModalProps {
  open: boolean;
  onClose: () => void;
  onPlayNow?: (left: string, right: string, fromName: string) => void;
}

export function CustomDuelModal({
  open,
  onClose,
  onPlayNow,
}: CustomDuelModalProps) {
  const [leftNode, setLeftNode] = useState("");
  const [rightNode, setRightNode] = useState("");
  const [fromName, setFromName] = useState("PLAYER");
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const canGenerate =
    leftNode.trim().length >= 2 && rightNode.trim().length >= 2;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canGenerate) return;

    const left = leftNode.trim().toUpperCase();
    const right = rightNode.trim().toUpperCase();
    const from = (fromName.trim() || "PLAYER").toUpperCase();

    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://build-your-bridge.vercel.app";
    const params = new URLSearchParams({
      customLeft: left,
      customRight: right,
      from,
    });
    const url = `${origin}/?${params.toString()}`;
    setGeneratedUrl(url);

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }

    telemetry.track("challenge_link_copied", {
      type: "custom_duel",
      customLeft: left,
      customRight: right,
      from,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-duel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/85 px-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="pixel-card max-h-[90dvh] w-full max-w-md overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#4D2480] pb-3">
          <h2
            id="custom-duel-title"
            className="font-pixel text-[9px] text-[#F8F5FF] uppercase"
          >
            ⚔️ CUSTOM 1v1 DUEL BUILDER
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-xs text-[#C4B5DC] hover:text-[#F8F5FF]"
            aria-label="Close custom duel builder"
          >
            ✕
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#C4B5DC]">
          Pick two absurdly unrelated concepts and send a live playable duel
          link to stump your friend.
        </p>

        <form onSubmit={handleGenerate} className="mt-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="duel-left"
                className="mb-1 block font-mono text-[10px] tracking-[0.1em] text-[#C4B5DC] uppercase"
              >
                NODE A (LEFT)
              </label>
              <input
                id="duel-left"
                type="text"
                maxLength={20}
                value={leftNode}
                onChange={(e) => {
                  setLeftNode(e.target.value);
                  setGeneratedUrl(null);
                }}
                placeholder="e.g. COSTCO"
                className="w-full border border-[#3D1A69] bg-[#130722] px-3 py-2 font-mono text-base text-[#F8F5FF] uppercase placeholder:normal-case placeholder:text-[#9B87BC] focus:border-[#FF2E93] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="duel-right"
                className="mb-1 block font-mono text-[10px] tracking-[0.1em] text-[#C4B5DC] uppercase"
              >
                NODE B (RIGHT)
              </label>
              <input
                id="duel-right"
                type="text"
                maxLength={20}
                value={rightNode}
                onChange={(e) => {
                  setRightNode(e.target.value);
                  setGeneratedUrl(null);
                }}
                placeholder="e.g. THERAPY"
                className="w-full border border-[#3D1A69] bg-[#130722] px-3 py-2 font-mono text-base text-[#F8F5FF] uppercase placeholder:normal-case placeholder:text-[#9B87BC] focus:border-[#FF2E93] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="duel-from"
              className="mb-1 block font-mono text-[10px] tracking-[0.1em] text-[#C4B5DC] uppercase"
            >
              YOUR CALLSIGN
            </label>
            <input
              id="duel-from"
              type="text"
              maxLength={16}
              value={fromName}
              onChange={(e) => {
                setFromName(e.target.value);
                setGeneratedUrl(null);
              }}
              placeholder="YOUR NAME"
              className="w-full border border-[#3D1A69] bg-[#130722] px-3 py-2 font-mono text-base text-[#F8F5FF] uppercase placeholder:normal-case placeholder:text-[#9B87BC] focus:border-[#FF2E93] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!canGenerate}
            className="btn-brass w-full py-2.5 font-pixel text-[9px] uppercase disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? "DUEL LINK COPIED ✓" : "GENERATE & COPY DUEL LINK"}
          </button>
        </form>

        {generatedUrl && (
          <div className="mt-3 space-y-2 border border-[#3D1A69] bg-[#130722] p-3">
            <p className="break-all font-mono text-[10px] text-[#C4B5DC]">
              {generatedUrl}
            </p>
            {onPlayNow && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPlayNow(
                    leftNode.trim().toUpperCase(),
                    rightNode.trim().toUpperCase(),
                    (fromName.trim() || "PLAYER").toUpperCase()
                  );
                }}
                className="btn-stone w-full py-2 font-mono text-[11px] font-bold uppercase"
              >
                TEST PLAY THIS DUEL &gt;&gt;
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
