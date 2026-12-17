"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { formatInr } from "@/lib/format";
import { quoteCart, type CartLine, type Quote } from "@/lib/cart/actions";
import { useCart } from "@/lib/cart/store";

/** A dark tile that sits on the white page: same token names, dark values. */
export const darkTile = "rounded-[var(--radius-lg)] bg-[#141414] p-6 text-[#fafafa] on-dark [--ink:#fafafa] [--ink-muted:#a3a3a3] [--line:#2e2e2e] [--line-strong:#6b6b6b] [--error:#ff8a80] [--brand:#4aae5e] [--brand-text:#4aae5e]";

export const KIND = {
  program: { label: "Program", base: "/programs" },
  event: { label: "Event ticket", base: "/events" },
  certification: { label: "Certification", base: "/certifications" },
};

export const priceLabel = (price: number | null) => (price === null ? "Price on request" : price === 0 ? "Free" : formatInr(price));

/**
 * The saved cart plus its price from the database. `ready` is false until localStorage has been read, so nothing flashes "empty".
 * While a new quote loads the previous one stays on screen; `lines` leaves out anything removed since.
 */
export function useQuote(code: string) {
  const items = useCart();
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [tries, setTries] = useState(0);
  const key = JSON.stringify([items, code, tries]);
  const [res, setRes] = useState<{ key: string; data: Awaited<ReturnType<typeof quoteCart>> } | null>(null);
  useEffect(() => {
    if (!items.length) return;
    let live = true;
    void quoteCart(items, code)
      .catch(() => ({ error: "We could not load your cart just now. Check your connection and try again." }))
      .then((data) => { if (live) setRes({ key, data }); });
    return () => { live = false; };
  }, [items, code, key]);
  const quote: Quote | null = res && "quote" in res.data ? res.data.quote : null;
  const loading = res?.key !== key;
  const lines: CartLine[] = quote?.lines.filter((l) => items.some((x) => x.id === l.id)) ?? [];
  return { items, ready, quote, lines, loading, error: !loading && res && "error" in res.data ? res.data.error : "", retry: () => setTries((n) => n + 1) };
}

export function Totals({ quote }: { quote: Quote }) {
  return (
    <dl className="space-y-2.5 text-[15px] tabular-nums">
      <div className="flex justify-between gap-4"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{formatInr(quote.subtotal)}</dd></div>
      {quote.discount > 0 && <div className="flex justify-between gap-4"><dt className="text-muted">Discount{quote.coupon ? ` (${quote.coupon})` : ""}</dt><dd className="font-semibold text-brand-text">-{formatInr(quote.discount)}</dd></div>}
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4"><dt className="font-semibold">Total</dt><dd className="display text-4xl">{formatInr(quote.total)}</dd></div>
    </dl>
  );
}
