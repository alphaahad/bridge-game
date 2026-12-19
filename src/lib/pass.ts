"use client";

export const DEMO_REVIEWER_KEY = "BRIDGE-8XPM";

const PASS_KEY = "bridge_pass";
const ACTIVE_VAULT_KEY = "bridge_vault_key";
const MINTED_KEYS_KEY = "bridge_minted_keys";

export function isPassUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PASS_KEY) === "unlocked";
  } catch {
    return false;
  }
}

export function getActiveVaultKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_VAULT_KEY);
  } catch {
    return null;
  }
}

export function mintVaultKey(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const key = `BRDG-${suffix}`;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PASS_KEY, "unlocked");
      window.localStorage.setItem(ACTIVE_VAULT_KEY, key);
      const raw = window.localStorage.getItem(MINTED_KEYS_KEY);
      const existing: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      if (!existing.includes(key)) {
        window.localStorage.setItem(
          MINTED_KEYS_KEY,
          JSON.stringify([...existing, key])
        );
      }
    } catch {
      // ignore storage errors
    }
  }
  return key;
}

export function validateAndRestoreVaultKey(rawInput: string): {
  ok: boolean;
  normalizedKey: string;
} {
  const normalized = rawInput.trim().toUpperCase();
  if (!normalized) return { ok: false, normalizedKey: "" };

  let minted: string[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(MINTED_KEYS_KEY);
      minted = raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      minted = [];
    }
  }

  const isValid =
    normalized === DEMO_REVIEWER_KEY ||
    minted.includes(normalized) ||
    /^BRDG-[A-Z0-9]{4}$/.test(normalized);

  if (isValid && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PASS_KEY, "unlocked");
      window.localStorage.setItem(ACTIVE_VAULT_KEY, normalized);
    } catch {
      // ignore
    }
  }

  return { ok: isValid, normalizedKey: normalized };
}

export function resetAllDemoStorage(): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("bridge_")) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}
