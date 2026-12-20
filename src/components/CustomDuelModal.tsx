"use client";

import React, { useMemo, useRef, useState } from "react";
import { drawRandomPair } from "@/data/conceptBank";
import {
  buildCustomDuelPayload,
  encodeDuelPayload,
  getSavedHostName,
  saveHostName,
  type DuelPayload,
} from "@/lib/duel";
import { telemetry } from "@/lib/telemetry";

type PairCount = 1 | 3 | 5;

interface PairRow {
  left: string;
  right: string;
}

interface CustomDuelModalProps {
  open: boolean;
  onClose: () => void;
  onPlayDuel?: (payload: DuelPayload) => void;
}

const INITIAL_ROWS: PairRow[] = [
  { left: "", right: "" },
  { left: "", right: "" },
  { left: "", right: "" },
  { left: "", right: "" },
  { left: "", right: "" },
];

export function CustomDuelModal({
  open,
  onClose,
  onPlayDuel,
}: CustomDuelModalProps) {
  const [pairCount, setPairCount] = useState<PairCount>(3);
  const [rows, setRows] = useState<PairRow[]>(INITIAL_ROWS);
  const [fromName, setFromName] = useState<string>(() => getSavedHostName());
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [generatedPayload, setGeneratedPayload] = useState<DuelPayload | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  const seenHashesRef = useRef<Set<string>>(new Set());

  const activeRows = useMemo(
    () => rows.slice(0, pairCount),
    [rows, pairCount]
  );

  const canGenerate = activeRows.every(
    (r) => r.left.trim().length >= 2 && r.right.trim().length >= 2
  );

  const hasEmptySlot = activeRows.some(
    (r) => r.left.trim().length < 2 || r.right.trim().length < 2
  );

  if (!open) return null;

  const drawCleanPair = (excludeWords: Set<string>): PairRow => {
    const drawn = drawRandomPair("mix", seenHashesRef.current, excludeWords);
    excludeWords.add(drawn.left);
    excludeWords.add(drawn.right);
    return { left: drawn.left, right: drawn.right };
  };

  const handleShuffleRow = (idx: number) => {
    const used = new Set<string>();
    rows.forEach((r, i) => {
      if (i !== idx) {
        if (r.left.trim()) used.add(r.left.trim().toUpperCase());
        if (r.right.trim()) used.add(r.right.trim().toUpperCase());
      }
    });
    const nextPair = drawCleanPair(used);
    setRows((prev) => prev.map((r, i) => (i === idx ? nextPair : r)));
    setGeneratedUrl(null);
    setGeneratedPayload(null);
  };

  const handleFillEmpty = () => {
    const used = new Set<string>();
    rows.slice(0, pairCount).forEach((r) => {
      if (r.left.trim()) used.add(r.left.trim().toUpperCase());
      if (r.right.trim()) used.add(r.right.trim().toUpperCase());
    });
    setRows((prev) =>
      prev.map((r, idx) => {
        if (idx >= pairCount) return r;
        if (r.left.trim().length >= 2 && r.right.trim().length >= 2) return r;
        return drawCleanPair(used);
      })
    );
    setGeneratedUrl(null);
    setGeneratedPayload(null);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canGenerate) return;

    const cleanedFrom = (fromName.trim() || "PLAYER").toUpperCase();
    saveHostName(cleanedFrom);

    const payload = buildCustomDuelPayload(cleanedFrom, activeRows);
    const encoded = encodeDuelPayload(payload);
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://build-your-bridge.vercel.app";
    const url = `${origin}/?duel=${encoded}`;

    setGeneratedPayload(payload);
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
      pairCount,
      from: cleanedFrom,
      urlLength: url.length,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-duel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/85 px-4 py-4 backdrop-blur-md"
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
          Pick 1, 3, or 5 pairs (or shuffle random ones) and send a live{" "}
          <span className="font-bold text-[#F8F5FF]">?duel=</span> challenge link.
        </p>

        {/* Compact Round-Count Selector: 1 PAIR | 3 PAIRS | 5 PAIRS */}
        <div
          className="mt-3 grid grid-cols-3 gap-1.5"
          role="group"
          aria-label="Number of pairs"
        >
          {([1, 3, 5] as const).map((cnt) => {
            const active = pairCount === cnt;
            return (
              <button
                key={cnt}
                type="button"
                onClick={() => {
                  setPairCount(cnt);
                  setGeneratedUrl(null);
                  setGeneratedPayload(null);
                }}
                className={`cursor-pointer border py-2 font-pixel text-[8px] uppercase transition-colors ${
                  active
                    ? "border-[#FF2E93] bg-[#421b6d] text-[#F8F5FF]"
                    : "border-[#3D1A69] bg-[#130722] text-[#C4B5DC] hover:border-[#6A32AD]"
                }`}
              >
                {cnt} {cnt === 1 ? "PAIR" : "PAIRS"}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleGenerate} className="mt-3.5 space-y-2.5">
          {activeRows.map((row, idx) => (
            <div
              key={`pair-row-${idx}`}
              className="border border-[#3D1A69] bg-[#130722] p-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-pixel text-[7px] text-[#C4B5DC] uppercase">
                  PAIR {idx + 1} / {pairCount}
                </span>
                <button
                  type="button"
                  onClick={() => handleShuffleRow(idx)}
                  className="cursor-pointer border border-[#4D2480] bg-[#2B124C] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F8F5FF] transition-colors hover:border-[#FF2E93]"
                >
                  🎲 Shuffle
                </button>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5">
                <input
                  type="text"
                  maxLength={20}
                  value={row.left}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, left: val } : item
                      )
                    );
                    setGeneratedUrl(null);
                    setGeneratedPayload(null);
                  }}
                  placeholder={idx === 0 ? "e.g. COSTCO" : "LEFT"}
                  aria-label={`Pair ${idx + 1} Left concept`}
                  className="min-w-0 border border-[#3D1A69] bg-[#0b0516] px-2.5 py-1.5 font-mono text-base text-[#F8F5FF] uppercase placeholder:normal-case placeholder:text-[#9B87BC] focus:border-[#FF2E93] focus:outline-none"
                />
                <span className="font-mono text-xs text-[#9B87BC]">↔</span>
                <input
                  type="text"
                  maxLength={20}
                  value={row.right}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, right: val } : item
                      )
                    );
                    setGeneratedUrl(null);
                    setGeneratedPayload(null);
                  }}
                  placeholder={idx === 0 ? "e.g. THERAPY" : "RIGHT"}
                  aria-label={`Pair ${idx + 1} Right concept`}
                  className="min-w-0 border border-[#3D1A69] bg-[#0b0516] px-2.5 py-1.5 font-mono text-base text-[#F8F5FF] uppercase placeholder:normal-case placeholder:text-[#9B87BC] focus:border-[#FF2E93] focus:outline-none"
                />
              </div>
            </div>
          ))}

          {hasEmptySlot && (
            <button
              type="button"
              onClick={handleFillEmpty}
              className="btn-stone w-full cursor-pointer py-2 font-mono text-[11px] font-bold uppercase"
            >
              🎲 SHUFFLE / FILL EMPTY PAIRS
            </button>
          )}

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
                setGeneratedPayload(null);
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
            <p className="line-clamp-2 break-all font-mono text-[10px] text-[#C4B5DC]">
              {generatedUrl}
            </p>
            {onPlayDuel && generatedPayload && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPlayDuel(generatedPayload);
                }}
                className="btn-stone w-full cursor-pointer py-2 font-mono text-[11px] font-bold uppercase"
              >
                TEST PLAY THIS {pairCount}-PAIR DUEL &gt;&gt;
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
