"use client";
import Link from "next/link";
import { useRef } from "react";
import { buttonClass } from "@/components/ui";
import { addToCart, useCart, type CartItem } from "@/lib/cart/store";
import { tileClass } from "./Tiles";
import { useMe } from "./useMe";

const wide = `${buttonClass("primary")} w-full sm:w-auto`;

/** Children are for visitors: hidden once we know someone is signed in. */
export function GuestOnly({ children, otherwise = null }: { children: React.ReactNode; otherwise?: React.ReactNode }) {
  return useMe()?.signedIn ? otherwise : children;
}

/** Every way of getting something starts here, free or paid, with or without an account. */
function CartButton({ item, className, label = "Add to cart" }: { item: CartItem; className: string; label?: string }) {
  const added = useRef(false);
  if (useCart().some((x) => x.id === item.id)) {
    // The button is replaced by this link, so a keyboard user's focus moves with it.
    return <Link href="/cart" ref={(el) => { if (el && added.current) { added.current = false; el.focus({ preventScroll: true }); } }} className={className}>Go to cart</Link>;
  }
  return <button type="button" className={className} onClick={() => { added.current = true; addToCart(item); }}>{label}</button>;
}

/** The bar pinned to the bottom of a program page: price on the left, the one right next step on the right. */
export function BuyBar({ id, slug, price, listPrice, paid, payable, open, talkHref }: {
  id: string; slug: string; price: string; listPrice?: string; paid: boolean;
  /** false once the registration deadline has passed or no batch is taking people */
  open: boolean;
  /** a paid program with a price set, so there is something to charge */
  payable: boolean; talkHref: string;
}) {
  const me = useMe();
  const enrolled = me?.signedIn && me.programIds.includes(id);
  const cls = `${wide} flex-1 whitespace-nowrap`;
  return (
    // No height of its own (the bar hangs upwards from it), so it never leaves an empty strip above the footer.
    <div className="pointer-events-none sticky bottom-0 z-40 flex h-0 flex-col justify-end">
      <div className="pointer-events-auto mx-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] w-[min(48rem,100%-1.5rem)] self-center rounded-[2rem] border border-[#2e2e2e] bg-[#141414] p-2 text-[#fafafa] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)] on-dark">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
          <p className="pl-4 text-lg font-bold">{price}{listPrice && <span className="ml-2 text-sm font-medium text-[#a3a3a3] line-through"><span className="sr-only">Was </span>{listPrice}</span>}</p>
          <div className="flex w-full gap-2 sm:w-auto">
            <Link href={talkHref} className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full border border-[#6b6b6b] px-5 text-[15px] font-semibold hover:border-[#4aae5e] sm:flex-none">Talk to us</Link>
            {!me ? (!paid || payable) && <span aria-hidden className={`${cls} invisible`}>Add to cart</span>
              : enrolled ? <Link href={`/learn/${slug}`} className={cls}>Continue learning</Link>
              : !open ? <span className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap px-4 text-[15px] font-semibold text-[#a3a3a3]">Registration is closed</span>
              : (!paid || payable) && <CartButton item={{ kind: "program", id }} className={cls} />}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The Attend card on an event page. Seats are counted by the database, so "all seats are taken" is learnt in the cart. */
export function AttendCard({ id, price, paid, payable, when, where, deadline, state, live }: {
  id: string; slug: string; price: string; paid: boolean; payable: boolean; when: string; where: string; deadline: string;
  state: "open" | "soon" | "closed" | "ended"; live: boolean;
}) {
  const me = useMe();
  const code = me?.signedIn ? me.tickets[id] : undefined;
  const primary = `${buttonClass("primary")} w-full`;
  const off = "inline-flex min-h-12 w-full items-center justify-center rounded-full border border-line-strong px-6 font-semibold text-muted";
  return (
    <aside aria-label="Attend this event" className={`${tileClass} p-6 lg:sticky lg:top-24`}>
      <p className="display text-3xl">{price}</p>
      <dl className="mt-4 space-y-3 text-[15px]">
        <div><dt className="text-sm text-muted">When</dt><dd className="font-semibold">{when}</dd></div>
        {where && <div><dt className="text-sm text-muted">Where</dt><dd className="font-semibold">{where}</dd></div>}
        {deadline && state !== "ended" && <div><dt className="text-sm text-muted">Register by</dt><dd className="font-semibold">{deadline}</dd></div>}
      </dl>
      <div className="mt-6">
        {code && state !== "ended" ? <Link href={`/account/tickets/${code}`} className={primary}>{live ? "Join now" : "View ticket"}</Link>
          : state === "ended" ? <p className={off}>Event ended</p>
          : state === "closed" ? <p className={off}>Registration is closed</p>
          : state === "soon" ? <p className={off}>Registration opens soon</p>
          : !me ? <span aria-hidden className={`${primary} invisible`}>Add to cart</span>
          : paid && !payable ? <Link href="/contact" className={primary}>Talk to us</Link>
          : <CartButton item={{ kind: "event", id }} className={primary} />}
      </div>
      {state === "open" && !paid && !code && <p className="mt-4 text-sm text-muted">We email your ticket, and remind you before it starts.</p>}
    </aside>
  );
}

/** The main button on a certification page. `price` is empty when nothing can be charged, and it is the only place the price shows. */
export function CertAction({ id, paid, price }: { id: string; slug: string; paid: boolean; price: string }) {
  const me = useMe();
  if (!me) return null;
  const primary = buttonClass("primary");
  if (me.signedIn && me.certificationIds.includes(id)) return <Link href="/account/certifications" className={primary}>You have this. View it</Link>;
  if (paid && !price) return null;
  return <CartButton item={{ kind: "certification", id }} className={primary} label={price ? `Add to cart · ${price}` : "Add to cart"} />;
}
