"use client";
import { useSyncExternalStore } from "react";

export type Channel = "pickup" | "delivery" | "dine_in";
export type CartLine = { key: string; itemId: string; quantity: number; modifierIds: string[]; notes: string };
export type CartMode = { channel: Channel; tableToken?: string; tableLabel?: string; zoneId?: string };
export type CartState = {
  lines: CartLine[];
  mode: CartMode;
  promo: string;
  pairingAccepted: boolean;
  pairingDismissed: boolean;
  /** Stable across retries so double taps and reconnects never duplicate an order. */
  idempotencyKey: string;
};

const KEY = "gs_cart_v1";
const EMPTY: CartState = { lines: [], mode: { channel: "pickup" }, promo: "", pairingAccepted: false, pairingDismissed: false, idempotencyKey: "" };

const listeners = new Set<() => void>();
let state: CartState = EMPTY;
let loaded = false;

function randomKey() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as CartState) };
  } catch {
    /* storage blocked (private mode): keep the cart in memory */
  }
}

function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function set(next: Partial<CartState>) {
  load();
  state = { ...state, ...next };
  if (state.lines.length && !state.idempotencyKey) state.idempotencyKey = randomKey();
  save();
  listeners.forEach((l) => l());
}

export const cart = {
  get: () => {
    load();
    return state;
  },
  add(line: Omit<CartLine, "key">) {
    const sig = `${line.itemId}|${[...line.modifierIds].sort().join(",")}|${line.notes}`;
    const current = cart.get().lines;
    const same = current.find((l) => `${l.itemId}|${[...l.modifierIds].sort().join(",")}|${l.notes}` === sig);
    const lines = same
      ? current.map((l) => (l === same ? { ...l, quantity: Math.min(20, l.quantity + line.quantity) } : l))
      : [...current, { ...line, key: randomKey().slice(0, 10) }];
    set({ lines });
  },
  update(key: string, patch: Partial<CartLine>) {
    set({ lines: cart.get().lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) });
  },
  remove(key: string) {
    const lines = cart.get().lines.filter((l) => l.key !== key);
    set({ lines, ...(lines.length ? {} : { idempotencyKey: "", pairingAccepted: false, pairingDismissed: false }) });
  },
  setMode(mode: CartMode) {
    set({ mode });
  },
  setPromo(promo: string) {
    set({ promo });
  },
  acceptPairing() {
    set({ pairingAccepted: true });
  },
  dismissPairing() {
    set({ pairingDismissed: true });
  },
  /** After a successful order: empty the cart but keep the mode. */
  clear() {
    set({ lines: [], promo: "", pairingAccepted: false, pairingDismissed: false, idempotencyKey: "" });
  },
};

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): CartState {
  return useSyncExternalStore(subscribe, cart.get, () => EMPTY);
}
