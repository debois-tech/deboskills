"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkoutTest } from "@/lib/cart/actions";
import { removeFromCart } from "@/lib/cart/store";
import { saveOrder } from "./order";
import { PayPanel } from "@/components/bento/PayPanel";
import { EmptyTile } from "@/components/bento/Tiles";
import { ButtonLink } from "@/components/ui";
import { formatInr } from "@/lib/format";
import { KIND, Totals, darkTile, priceLabel, useQuote } from "./shared";

/** The order for the whole cart, priced again by the database. Anything that is not a payable order goes back to the cart. */
export function CheckoutView({ code, name, email, test, preview }: { code: string; name: string; email: string; test: boolean; preview?: "failure" }) {
  const router = useRouter();
  const [paid, setPaid] = useState(false);
  const { items, ready, quote, lines, loading, error } = useQuote(code);
  const buyable = lines.filter((l) => l.status === "ok");
  const backToCart = !paid && ready && (items.length === 0 || (!loading && quote !== null && (!buyable.length || quote.total === 0 || quote.coupon_error !== null)));
  useEffect(() => { if (backToCart) router.replace("/cart"); }, [backToCart, router]);

  /** Resolves to an error message, or "" once access is given and the confirmation page is on its way. */
  const pay = async () => {
    if (!quote) return "Your order is still loading.";
    const res = await checkoutTest(items, quote.coupon ?? "").catch(() => ({ error: "Check your connection and try again." }));
    if ("error" in res) return res.error;
    setPaid(true);
    saveOrder(buyable);
    buyable.forEach((l) => removeFromCart(l.id));
    router.replace("/checkout/success");
    return "";
  };

  return (
    <section className="light-surface min-h-[70dvh] py-10 sm:py-16" aria-labelledby="checkout-title">
      <div className="container-x max-w-5xl">
        <h1 id="checkout-title" className="display mb-8 text-4xl sm:mb-10 sm:text-6xl">Checkout</h1>
        {error ? (
          <EmptyTile title="Your order did not load." body={error}><ButtonLink href="/cart">Back to cart</ButtonLink></EmptyTile>
        ) : !quote || loading || backToCart || paid ? (
          <div aria-busy="true" className="grid gap-4 lg:grid-cols-2">
            <span className="sr-only" role="status">Loading your order</span>
            <div className="skeleton h-72 !rounded-[var(--radius-lg)]" /><div className="skeleton h-72 !rounded-[var(--radius-lg)]" />
          </div>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <div className={`${darkTile} sm:p-8`}>
              <h2 className="display text-3xl">Order summary</h2>
              <ul className="my-6 divide-y divide-line border-y border-line">
                {buyable.map((l) => (
                  <li key={l.id} className="flex items-baseline justify-between gap-4 py-3">
                    <span className="min-w-0"><span className="block font-semibold">{l.title}</span><span className="text-sm text-muted">{KIND[l.kind].label}</span></span>
                    <span className="shrink-0 font-semibold tabular-nums">{priceLabel(l.price)}</span>
                  </li>
                ))}
              </ul>
              <Totals quote={quote} />
            </div>
            <PayPanel price={formatInr(quote.total)} name={name} email={email} back="/cart" preview={preview} pay={test ? pay : undefined} />
          </div>
        )}
      </div>
    </section>
  );
}
