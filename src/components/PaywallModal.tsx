"use client";

import React, { useEffect, useState } from "react";
import { mintVaultKey } from "@/lib/pass";
import { telemetry } from "@/lib/telemetry";
import { soundEngine } from "@/lib/sound";

export type PaywallTrigger =
  | "genius_answers"
  | "redeem"
  | "deck"
  | "endless"
  | "custom_duel"
  | "host_duel"
  | "duel_rematch"
  | "header_badge"
  | "general";

export type PppRegion = "US" | "IN";
export type PlanId = "biweekly" | "monthly" | "annual";

interface PaywallModalProps {
  open: boolean;
  trigger: PaywallTrigger;
  deckName?: string;
  hostName?: string;
  onClose: () => void;
  onUnlocked: (vaultKey: string) => void;
}

const PRICING: Record<
  PppRegion,
  Record<PlanId, { label: string; price: string; cadence: string; sub: string }>
> = {
  US: {
    biweekly: {
      label: "BI-WEEKLY PASS",
      price: "$2.49",
      cadence: "/ 2 wks",
      sub: "Low-friction trial sprint",
    },
    monthly: {
      label: "MONTHLY PASS",
      price: "$3.49",
      cadence: "/ mo",
      sub: "Cancel anytime, zero login",
    },
    annual: {
      label: "ANNUAL PASS",
      price: "$22.99",
      cadence: "/ yr",
      sub: "Save 45% • $1.91/mo",
    },
  },
  IN: {
    biweekly: {
      label: "BI-WEEKLY PASS",
      price: "₹59",
      cadence: "/ 2 wks",
      sub: "Instant UPI • Zero login",
    },
    monthly: {
      label: "MONTHLY PASS",
      price: "₹99",
      cadence: "/ mo",
      sub: "Cancel anytime via UPI",
    },
    annual: {
      label: "ANNUAL PASS",
      price: "₹599",
      cadence: "/ yr",
      sub: "Save 50% • ₹50/mo",
    },
  },
};

function getDynamicHeadline(
  trigger: PaywallTrigger,
  deckName?: string,
  hostName?: string
): string {
  switch (trigger) {
    case "genius_answers":
      return "SEE EVERY 100-PT GENIUS CONNECTION";
    case "redeem":
      return "FIX YOUR BROKEN BRIDGE — UNLOCK UNLIMITED RETRIES";
    case "deck":
      return deckName
        ? `UNLOCK ${deckName.toUpperCase()} — 5 LATERAL SPANS`
        : "UNLOCK ALL 4 THEMED BRAIN DECKS";
    case "endless":
      return "ENTER ENDLESS RUSH — INFINITE SURVIVAL";
    case "custom_duel":
      return "BUILD CUSTOM 1v1 FRIEND DUELS";
    case "host_duel":
      return "HOST UNLIMITED 1v1 DUELS — FRIENDS PLAY FREE";
    case "duel_rematch":
      return `YOU PLAYED ${(hostName || "YOUR FRIEND").toUpperCase()}'S DUEL FREE — UNLOCK PRO TO SEND REMATCHES`;
    case "header_badge":
      return "UPGRADE TO BRIDGE PRO — 124K+ PAIRS";
    default:
      return "UNLOCK THE FULL BRIDGE PRO PASS";
  }
}

export function PaywallModal({
  open,
  trigger,
  deckName,
  hostName,
  onClose,
  onUnlocked,
}: PaywallModalProps) {
  const [region, setRegion] = useState<PppRegion>("US");
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("annual");
  const [mintedKey, setMintedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    if (open) {
      telemetry.track("paywall_viewed", {
        trigger,
        ...(deckName ? { deckName } : {}),
        region,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trigger, deckName]);

  if (!open) return null;

  const handleClose = () => {
    setMintedKey(null);
    setCopiedKey(false);
    onClose();
  };

  const handleToggleRegion = (next: PppRegion) => {
    if (next === region) return;
    setRegion(next);
    telemetry.track("ppp_region_toggled", {
      from: region,
      to: next,
      currency: next === "US" ? "USD" : "INR",
    });
  };

  const handleExpressCheckout = (method: string) => {
    soundEngine.unlock();
    const key = mintVaultKey();
    const planInfo = PRICING[region][selectedPlan];
    setMintedKey(key);
    soundEngine.playTierReveal("GENIUS");
    telemetry.track("checkout_completed", {
      plan: selectedPlan,
      region,
      price: planInfo.price,
      paymentMethod: method,
      trigger,
      vaultKey: key,
    });
    onUnlocked(key);
  };

  const handleCopyKey = async () => {
    if (!mintedKey) return;
    try {
      await navigator.clipboard.writeText(mintedKey);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // ignore
    }
  };

  const activePlans = PRICING[region];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/85 px-4 py-6 backdrop-blur-md"
      onClick={handleClose}
    >
      <div
        className="pixel-card relative max-h-[92dvh] w-full max-w-md overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Eyebrow + Close */}
        <div className="flex items-center justify-between border-b-2 border-[var(--theme-border)] pb-3">
          <span className="flex items-center gap-2 font-pixel text-[8px] text-[#00F59B] uppercase sm:text-[9px]">
            <span className="h-2 w-2 bg-[#00F59B] shadow-[0_0_8px_#00F59B]" />
            BRIDGE PRO • ZERO-ACCOUNT
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="font-mono text-xs text-[#8892A8] hover:text-[#F4F6FA]"
            aria-label="Close paywall"
          >
            ✕
          </button>
        </div>

        {mintedKey ? (
          /* POST-CHECKOUT VAULT KEY RECEIPT */
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-[#00F59B]/60 bg-[#00F59B]/15 font-mono text-xl text-[#00F59B] shadow-[0_0_20px_rgba(0,245,155,0.35)]">
              ✦
            </div>
            <h2
              id="paywall-title"
              className="mt-3 font-sans text-lg font-bold tracking-[0.03em] text-[#F4F6FA] uppercase"
            >
              SIGNAL PASS UNLOCKED
            </h2>
            <p className="mt-1 text-xs text-[#8892A8]">
              All 100-Pt Genius Answers, Endless Rush, 4 Brain Decks, Retries &amp;
              Custom 1v1 Duels are now live.
            </p>

            {/* Minted Vault Key Hardware Box */}
            <div className="mt-4 w-full rounded-sm border border-[#00F59B]/50 bg-[#0B0D12] p-3.5">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#8892A8] uppercase">
                YOUR ACCOUNTLESS VAULT KEY
              </p>
              <div className="mt-2 flex items-center justify-between gap-2 rounded-sm border border-[#252B3B] bg-[#141822] px-3 py-2">
                <span className="font-mono text-lg font-bold tracking-[0.18em] text-[#00F59B]">
                  {mintedKey}
                </span>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  className="rounded-sm border border-[#343D54] bg-[#0B0D12] px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#F4F6FA] uppercase transition-colors hover:border-[#00F59B] hover:text-[#00F59B]"
                >
                  {copiedKey ? "COPIED ✓" : "COPY"}
                </button>
              </div>
              <p className="mt-2 font-mono text-[10px] text-[#8892A8]">
                Saved locally &amp; sent to your receipt email
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-4 w-full rounded-sm bg-[#00F59B] py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#0B0D12] uppercase transition-all hover:brightness-110"
            >
              [ RETURN TO RESULTS → ]
            </button>
          </div>
        ) : (
          /* OPTION B GEO-PPP PAYWALL */
          <div className="mt-4 flex flex-col gap-3.5">
            <div>
              <h2
                id="paywall-title"
                className="font-sans text-lg font-bold leading-tight tracking-[0.02em] text-[#F4F6FA] uppercase"
              >
                {getDynamicHeadline(trigger, deckName, hostName)}
              </h2>
              <p className="mt-1 font-mono text-[11px] text-[#8892A8]">
                ♾️ Endless Rush • 💡 100-Pt Answers • 🃏 4 Decks • 🔄 Retries •
                ⚔️ Custom Duels
              </p>
            </div>

            {/* Live Geo-PPP Region Toggle */}
            <div className="flex items-center justify-between rounded-sm border border-[#252B3B] bg-[#0B0D12] p-1 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => handleToggleRegion("US")}
                className={`flex-1 rounded-[2px] py-1.5 font-bold tracking-[0.1em] transition-colors ${
                  region === "US"
                    ? "bg-[#1A202E] text-[#F4F6FA]"
                    : "text-[#8892A8] hover:text-[#F4F6FA]"
                }`}
              >
                🇺🇸 US USD
              </button>
              <button
                type="button"
                onClick={() => handleToggleRegion("IN")}
                className={`flex-1 rounded-[2px] py-1.5 font-bold tracking-[0.1em] transition-colors ${
                  region === "IN"
                    ? "bg-[#1A202E] text-[#F4F6FA]"
                    : "text-[#8892A8] hover:text-[#F4F6FA]"
                }`}
              >
                🇮🇳 India INR
              </button>
            </div>

            {/* 3 Option B Pricing Cards */}
            <div className="space-y-2">
              {(["biweekly", "monthly", "annual"] as PlanId[]).map((planId) => {
                const plan = activePlans[planId];
                const isSelected = selectedPlan === planId;
                const isBest = planId === "annual";
                return (
                  <button
                    key={planId}
                    type="button"
                    onClick={() => setSelectedPlan(planId)}
                    className={`relative flex w-full items-center justify-between rounded-sm border px-3.5 py-3 text-left transition-all ${
                      isSelected
                        ? "border-[#00F59B] bg-[#00F59B]/10 shadow-[0_0_20px_-8px_rgba(0,245,155,0.45)]"
                        : "border-[#252B3B] bg-[#0B0D12]/80 hover:border-[#343D54]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold tracking-[0.12em] text-[#F4F6FA]">
                          {plan.label}
                        </span>
                        {isBest && (
                          <span className="rounded-[2px] bg-[#FFB800] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.1em] text-[#0B0D12]">
                            BEST VALUE
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-[#8892A8]">
                        {plan.sub}
                      </p>
                    </div>

                    <div className="text-right font-mono">
                      <span className="text-base font-bold text-[#F4F6FA]">
                        {plan.price}
                      </span>
                      <span className="ml-1 text-[10px] text-[#8892A8]">
                        {plan.cadence}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Simulated 1-Click Stripe Express Checkout */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  handleExpressCheckout(region === "IN" ? "UPI_EXPRESS" : "STRIPE_EXPRESS")
                }
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#00F59B] bg-[#00F59B] py-3 font-pixel text-[10px] text-[#0B0D12] uppercase"
              >
                <span>
                  UNLOCK PRO • {activePlans[selectedPlan].price}
                </span>
              </button>

              {/* Express Payment Method Badges */}
              <div className="flex items-center justify-center gap-2 font-mono text-[10px] text-[#8892A8]">
                <span className="rounded-sm border border-[#252B3B] bg-[#0B0D12] px-2 py-0.5 text-[#F4F6FA]">
                   Pay
                </span>
                <span className="rounded-sm border border-[#252B3B] bg-[#0B0D12] px-2 py-0.5 text-[#F4F6FA]">
                  G Pay
                </span>
                <span className="rounded-sm border border-[#252B3B] bg-[#0B0D12] px-2 py-0.5 text-[#F4F6FA]">
                  UPI
                </span>
                <span className="text-[9px] tracking-[0.08em]">
                  STRIPE EXPRESS • NO ACCOUNT
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
