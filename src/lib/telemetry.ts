"use client";

export type TelemetryEventName =
  | "home_viewed"
  | "home_play_clicked"
  | "home_mode_preview_clicked"
  | "optional_practice_started"
  | "optional_practice_completed"
  | "onboarding_started"
  | "onboarding_hint_tapped"
  | "onboarding_completed"
  | "onboarding_skipped"
  | "home_bridge_graphic_clicked"
  | "run_started"
  | "span_submitted"
  | "span_scored"
  | "guardrail_triggered"
  | "result_card_viewed"
  | "share_card_exported"
  | "challenge_link_copied"
  | "duel_link_created"
  | "duel_accepted"
  | "duel_completed"
  | "paywall_viewed"
  | "ppp_region_toggled"
  | "checkout_completed"
  | "vault_key_restored";

export interface TelemetryEvent {
  id: string;
  event: TelemetryEventName;
  timestamp: string;
  properties: Record<string, unknown>;
}

type TelemetryListener = (events: TelemetryEvent[]) => void;

class TelemetryStore {
  private events: TelemetryEvent[] = [];
  private listeners = new Set<TelemetryListener>();
  private counter = 0;

  public track(
    event: TelemetryEventName,
    properties: Record<string, unknown> = {}
  ): void {
    this.counter += 1;
    const entry: TelemetryEvent = {
      id: `evt_${this.counter}_${Date.now().toString(36)}`,
      event,
      timestamp: new Date().toISOString(),
      properties,
    };
    this.events = [entry, ...this.events].slice(0, 80);
    this.notify();
  }

  public getEvents(): TelemetryEvent[] {
    return this.events;
  }

  public clear(): void {
    this.events = [];
    this.notify();
  }

  public subscribe(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    listener(this.events);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.events);
    }
  }
}

export const telemetry = new TelemetryStore();
