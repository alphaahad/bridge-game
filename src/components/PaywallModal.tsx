"use client";

import React, { useEffect, useState } from "react";
import { mintVaultKey } from "@/lib/pass";
import { telemetry } from "@/lib/telemetry";
import { soundEngine } from "@/lib/sound";
import type { ThemeCategoryId } from "@/lib/themes";

export type PaywallTrigger =
  | "genius_answers"
  | "redeem"
  | "deck"
  | "endless"
  | "custom_duel"
  | "host_duel"
  | "duel_rematch"
  | "header_free"
  | "general";

export type OriginScreen = "splash" | "playing" | "verdict" | "duel_verdict";

export interface PendingPaywallAction {
  trigger: PaywallTrigger;
  deckId?: ThemeCategoryId;
  deckName?: string;
  spanIndex?: number;
  hostName?: string;
}

export type PppRegion = "US" | "IN";
export type PlanId = "biweekly" | "monthly" | "annual";

interface PaywallModalProps {
  open: boolean;
  originScreen: OriginScreen;
  pendingAction: PendingPaywallAction;
  onClose: () => void;
  onUnlocked: (vaultKey: string) => void;
  onExecutePendingAction: (action: PendingPaywallAction) => void;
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

function getDynamicHeadline(action: PendingPaywallAction): string {
  switch (action.trigger) {
    case "genius_answers":
      return "SEE EVERY 100-PT GENIUS CONNECTION";
    case "redeem":
      return "FIX YOUR BROKEN BRIDGE — UNLOCK UNLIMITED RETRIES";
    case "deck":
      return action.deckName
        ? `UNLOCK ${action.deckName.toUpperCase()} — 126K+ PAIRS`
        : "UNLOCK ALL 6 CATEGORY CARTRIDGES";
    case "endless":
      return "ENTER ENDLESS RUSH — 126K+ PAIRS SURVIVAL";
    case "custom_duel":
      return "BUILD CUSTOM 1v1 FRIEND DUELS";
    case "host_duel":
      return "HOST UNLIMITED 1v1 DUELS — FRIENDS PLAY FREE";
    case "duel_rematch":
      return `YOU PLAYED ${(action.hostName || "YOUR FRIEND").toUpperCase()}'S DUEL FREE — UNLOCK PRO TO SEND REMATCHES`;
    case "header_free":
      return "UPGRADE TO BRIDGE PRO — 126K+ PAIRS";
    default:
      return "UNLOCK THE FULL BRIDGE PRO PASS";
  }
}

function getDismissLabel(originScreen: OriginScreen): string {
  switch (originScreen) {
    case "splash":
      return "Back to Home";
    case "playing":
      return "Resume Game";
    case "verdict":
      return "Back to Results";
    case "duel_verdict":
      return "Back to Duel";
  }
}

function getPostCheckoutCtaLabel(
  action: PendingPaywallAction,
  originScreen: OriginScreen
): string {
  switch (action.trigger) {
    case "header_free":
      return originScreen === "playing"
        ? "RESUME GAME AS PRO >>"
        : "START PLAYING AS PRO >>";
    case "endless":
      return "LAUNCH ENDLESS RUSH >>";
    case "deck":
      return `PLAY ${(action.deckName || "CARTRIDGE").toUpperCase()} >>`;
    case "host_duel":
      return "CREATE 1v1 DUEL LINK >>";
    case "duel_rematch":
      return "START REMATCH DUEL >>";
    case "redeem":
      return "RETRY THAT ROUND >>";
    case "genius_answers":
      return "SEE UNLOCKED ANSWERS >>";
    case "custom_duel":
      return "BUILD CUSTOM DUEL >>";
    default:
      return "START PLAYING AS PRO >>";
  }
}

export function PaywallModal({
  open,
  originScreen,
  pendingAction,
  onClose,
  onUnlocked,
  onExecutePendingAction,
}: PaywallModalProps) {
  const [region, setRegion] = useState<PppRegion>("US");
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("annual");
  const [mintedKey, setMintedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    if (open) {
      telemetry.track("paywall_viewed", {
        trigger: pendingAction.trigger,
        originScreen,
        ...(pendingAction.deckName ? { deckName: pendingAction.deckName } : {}),
        region,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingAction.trigger, pendingAction.deckName, originScreen]);

  if (!open) return null;

  const dismissLabel = getDismissLabel(originScreen);
  const postCheckoutLabel = getPostCheckoutCtaLabel(
    pendingAction,
    originScreen
  );

  const handleClose = () => {
    setMintedKey(null);
    setCopiedKey(false);
    onClose();
  };

  const handleContinueAfterUnlock = () => {
    const actionToRun = pendingAction;
    setMintedKey(null);
    setCopiedKey(false);
    onExecutePendingAction(actionToRun);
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
      trigger: pendingAction.trigger,
      originScreen,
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
        {/* Top Eyebrow + Context-Aware Dismiss Button */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--theme-border)] pb-3">
          <span className="flex items-center gap-2 font-pixel text-[8px] text-[#00F59B] uppercase sm:text-[9px]">
            <span className="h-2 w-2 bg-[#00F59B] shadow-[0_0_8px_#00F59B]" />
            BRIDGE PRO • ZERO-ACCOUNT
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="border border-[var(--theme-border)] bg-[#081210] px-2 py-1 font-mono text-[10px] font-bold text-[#9BB0A8] transition-colors hover:border-[#F4F6FA] hover:text-[#F4F6FA]"
            aria-label={dismissLabel}
          >
            ✕ {dismissLabel}
          </button>
        </div>

        {mintedKey ? (
          /* POST-CHECKOUT VAULT KEY RECEIPT WITH CONTEXT-AWARE PRIMARY CTA */
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="flex h-11 w-11 items-center justify-center border-2 border-[#00F59B] bg-[#00F59B]/15 font-mono text-xl text-[#00F59B] shadow-[0_0_20px_rgba(0,245,155,0.35)]">
              ✦
            </div>
            <h2
              id="paywall-title"
              className="mt-3 font-pixel text-xs leading-relaxed text-[#F4F6FA] uppercase"
            >
              SIGNAL PASS UNLOCKED
            </h2>
            <p className="mt-1.5 font-mono text-xs text-[#9BB0A8]">
              126K+ Pairs, Endless Rush, 6 Category Cartridges, 100-Pt Answers,
              Retries &amp; 1v1 Ghost Duels are now live.
            </p>

            {/* Minted Vault Key Hardware Box */}
            <div className="mt-4 w-full border-2 border-[#00F59B]/60 bg-[#07120F] p-3.5">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#9BB0A8] uppercase">
                YOUR ACCOUNTLESS VAULT KEY
              </p>
              <div className="mt-2 flex items-center justify-between gap-2 border-2 border-[var(--theme-border)] bg-[#0B1B17] px-3 py-2">
                <span className="font-mono text-lg font-bold tracking-[0.18em] text-[#00F59B]">
                  {mintedKey}
                </span>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  className="border-2 border-[var(--theme-border)] bg-[#081210] px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#F4F6FA] uppercase transition-colors hover:border-[#00F59B] hover:text-[#00F59B]"
                >
                  {copiedKey ? "COPIED ✓" : "COPY"}
                </button>
              </div>
              <p className="mt-2 font-mono text-[10px] text-[#9BB0A8]">
                Saved locally &amp; sent to your receipt email
              </p>
            </div>

            <button
              type="button"
              onClick={handleContinueAfterUnlock}
              className="pixel-btn mt-4 w-full border-[#00F59B] bg-[#00F59B] py-3 font-pixel text-[9px] text-[#081210] uppercase sm:text-[10px]"
            >
              {postCheckoutLabel}
            </button>
          </div>
        ) : (
          /* OPTION B GEO-PPP PAYWALL */
          <div className="mt-4 flex flex-col gap-3.5">
            <div>
              <h2
                id="paywall-title"
                className="font-mono text-base font-bold leading-snug tracking-[0.02em] text-[#F4F6FA] uppercase sm:text-lg"
              >
                {getDynamicHeadline(pendingAction)}
              </h2>
              <p className="mt-1 font-mono text-[11px] text-[#9BB0A8]">
                ♾️ Endless Rush (126K+ Pairs) • 💡 100-Pt Answers • 🃏 6
                Cartridges • 🔄 Retries • ⚔️ 1v1 Duels
              </p>
            </div>

            {/* Live Geo-PPP Region Toggle */}
            <div className="flex items-center justify-between border-2 border-[var(--theme-border)] bg-[#07120F] p-1 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => handleToggleRegion("US")}
                className={`flex-1 py-1.5 font-bold tracking-[0.08em] transition-colors ${
                  region === "US"
                    ? "bg-[var(--theme-panel)] text-[#F4F6FA]"
                    : "text-[#9BB0A8] hover:text-[#F4F6FA]"
                }`}
              >
                🇺🇸 US USD
              </button>
              <button
                type="button"
                onClick={() => handleToggleRegion("IN")}
                className={`flex-1 py-1.5 font-bold tracking-[0.08em] transition-colors ${
                  region === "IN"
                    ? "bg-[var(--theme-panel)] text-[#F4F6FA]"
                    : "text-[#9BB0A8] hover:text-[#F4F6FA]"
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
                    className={`relative flex w-full items-center justify-between border-2 px-3.5 py-3 text-left transition-all ${
                      isSelected
                        ? "border-[#00F59B] bg-[#00F59B]/10 shadow-[0_0_20px_-8px_rgba(0,245,155,0.45)]"
                        : "border-[var(--theme-border)] bg-[#07120F]/90 hover:border-[#F4C95D]/60"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold tracking-[0.1em] text-[#F4F6FA]">
                          {plan.label}
                        </span>
                        {isBest && (
                          <span className="bg-[#F4C95D] px-1.5 py-0.5 font-pixel text-[7px] text-[#081210]">
                            BEST VALUE
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-[#9BB0A8]">
                        {plan.sub}
                      </p>
                    </div>

                    <div className="text-right font-mono">
                      <span className="text-base font-bold text-[#F4F6FA]">
                        {plan.price}
                      </span>
                      <span className="ml-1 text-[10px] text-[#9BB0A8]">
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
                  handleExpressCheckout(
                    region === "IN" ? "UPI_EXPRESS" : "STRIPE_EXPRESS"
                  )
                }
                className="pixel-btn flex w-full items-center justify-center gap-2 border-[#00F59B] bg-[#00F59B] py-3 font-pixel text-[10px] text-[#081210] uppercase"
              >
                <span>UNLOCK PRO • {activePlans[selectedPlan].price}</span>
              </button>

              {/* Express Payment Method Badges */}
              <div className="flex items-center justify-center gap-2 font-mono text-[10px] text-[#9BB0A8]">
                <span className="border border-[var(--theme-border)] bg-[#07120F] px-2 py-0.5 text-[#F4F6FA]">
                  Apple Pay
                </span>
                <span className="border border-[var(--theme-border)] bg-[#07120F] px-2 py-0.5 text-[#F4F6FA]">
                  G Pay
                </span>
                <span className="border border-[var(--theme-border)] bg-[#07120F] px-2 py-0.5 text-[#F4F6FA]">
                  UPI
                </span>
                <span className="text-[9px] tracking-[0.06em]">
                  STRIPE EXPRESS • NO ACCOUNT
                </span>
              </div>

              {/* Explicit Context-Aware Dismiss Link */}
              <button
                type="button"
                onClick={handleClose}
                className="w-full pt-1 text-center font-mono text-[11px] font-bold text-[#9BB0A8] uppercase hover:text-[#F4F6FA]"
              >
                [ {dismissLabel} ]
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
