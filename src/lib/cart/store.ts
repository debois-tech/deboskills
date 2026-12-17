"use client";
import { useSyncExternalStore } from "react";

/** The cart holds ids only, in the browser, so visitors can fill it before they sign up. Prices and availability always come from quoteCart(). */
export type CartKind = "program" | "event" | "certification";
export type CartItem = { kind: CartKind; id: string };

const KEY = "deboskills.cart";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; items: CartItem[] } = { raw: null, items: EMPTY };

function read(): CartItem[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return cache.items; }
  if (raw !== cache.raw) {
    let items = EMPTY;
    try {
      const v: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(v)) items = v.filter((x): x is CartItem => ["program", "event", "certification"].includes(x?.kind) && typeof x?.id === "string").slice(0, 50);
    } catch { /* a damaged value is an empty cart */ }
    cache = { raw, items };
  }
  return cache.items;
}
function write(items: CartItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { cache = { raw: cache.raw, items }; }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => { listeners.delete(l); window.removeEventListener("storage", l); };
}

export const addToCart = (item: CartItem) => write([...read().filter((x) => x.id !== item.id), { kind: item.kind, id: item.id }]);
export const removeFromCart = (id: string) => write(read().filter((x) => x.id !== id));
export const clearCart = () => write([]);
/** Empty during server rendering and hydration, then the saved cart. Stable reference until the cart changes. */
export const useCart = (): CartItem[] => useSyncExternalStore(subscribe, read, () => EMPTY);
