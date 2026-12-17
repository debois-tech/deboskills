import type { CartLine } from "@/lib/cart/actions";

/** What the last checkout gave access to, so the confirmation page can list it. Display only, and gone when the tab closes. */
const KEY = "deboskills.order";
export type OrderLine = Pick<CartLine, "kind" | "id" | "slug" | "title">;
export function saveOrder(lines: CartLine[]) {
  try { sessionStorage.setItem(KEY, JSON.stringify(lines.map(({ kind, id, slug, title }) => ({ kind, id, slug, title })))); } catch { /* the page falls back to a generic message */ }
}
export function readOrder(): string {
  try { return sessionStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; }
}
