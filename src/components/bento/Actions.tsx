"use client";
import Link from "next/link";
import { useActionState } from "react";
import { buttonClass } from "@/components/ui";
import { attendEvent, claimCertification, enrollFree } from "@/lib/student/actions";
import { tileClass } from "./Tiles";
import { useMe } from "./useMe";

const wide = `${buttonClass("primary")} w-full sm:w-auto`;
const signupThen = (path: string) => `/signup?next=${encodeURIComponent(path)}`;

/** Children are for visitors: hidden once we know someone is signed in. */
export function GuestOnly({ children, otherwise = null }: { children: React.ReactNode; otherwise?: React.ReactNode }) {
  return useMe()?.signedIn ? otherwise : children;
}

/** The bar pinned to the bottom of a program page: price on the left, the one right next step on the right. */
export function BuyBar({ id, slug, price, listPrice, paid, payable, offline, talkHref }: {
  id: string; slug: string; price: string; listPrice?: string; paid: boolean;
  /** a paid program with a price set, so checkout has something to charge */
  payable: boolean; offline: boolean; talkHref: string;
}) {
  const me = useMe();
  const [state, action, pending] = useActionState(enrollFree, undefined);
  const enrolled = me?.signedIn && me.programIds.includes(id);
  const verb = offline ? "Book my seat" : "Enroll now";
  return (
    // No height of its own (the bar hangs upwards from it), so it never leaves an empty strip above the footer.
    <div className="pointer-events-none sticky bottom-0 z-40 flex h-0 flex-col justify-end">
      <div className="pointer-events-auto mx-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] w-[min(48rem,100%-1.5rem)] self-center rounded-[2rem] border border-[#2e2e2e] bg-[#141414] p-2 text-[#fafafa] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)] on-dark">
        {state?.error && <p role="alert" className="px-4 pb-2 pt-1 text-sm font-medium text-[#ff8a80]">{state.error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
          <p className="pl-4 text-lg font-bold">{price}{listPrice && <span className="ml-2 text-sm font-medium text-[#a3a3a3] line-through"><span className="sr-only">Was </span>{listPrice}</span>}</p>
          <div className="flex w-full gap-2 sm:w-auto">
            <Link href={talkHref} className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full border border-[#6b6b6b] px-5 text-[15px] font-semibold hover:border-[#4aae5e] sm:flex-none">Talk to us</Link>
            {!me ? (!paid || payable) && <span aria-hidden className={`${wide} invisible flex-1 whitespace-nowrap`}>{verb}</span>
              : enrolled ? <Link href={`/learn/${slug}`} className={`${wide} flex-1 whitespace-nowrap`}>Continue learning</Link>
              : paid ? (payable && <Link href={me.signedIn ? `/checkout/programs/${slug}` : signupThen(`/checkout/programs/${slug}`)} className={`${wide} flex-1 whitespace-nowrap`}>{verb}</Link>)
              : me.signedIn ? (
                <form action={action} className="flex flex-1">
                  <input type="hidden" name="id" value={id} /><input type="hidden" name="slug" value={slug} />
                  <button type="submit" disabled={pending} className={`${wide} flex-1 whitespace-nowrap`}>{pending ? "Enrolling…" : verb}</button>
                </form>
              ) : <Link href={signupThen(`/programs/${slug}`)} className={`${wide} flex-1 whitespace-nowrap`}>Sign up to enroll</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The Attend card on an event page. Seats are counted by the database, so "all seats are taken" is learnt on pressing the button. */
export function AttendCard({ id, slug, price, paid, payable, when, where, state, live }: {
  id: string; slug: string; price: string; paid: boolean; payable: boolean; when: string; where: string;
  state: "open" | "closed" | "ended"; live: boolean;
}) {
  const me = useMe();
  const [res, action, pending] = useActionState(attendEvent, undefined);
  const code = me?.signedIn ? me.tickets[id] : undefined;
  const off = "inline-flex min-h-12 w-full items-center justify-center rounded-full border border-line-strong px-6 font-semibold text-muted";
  return (
    <aside aria-label="Attend this event" className={`${tileClass} p-6 lg:sticky lg:top-24`}>
      <p className="display text-3xl">{price}</p>
      <dl className="mt-4 space-y-3 text-[15px]">
        <div><dt className="text-sm text-muted">When</dt><dd className="font-semibold">{when}</dd></div>
        {where && <div><dt className="text-sm text-muted">Where</dt><dd className="font-semibold">{where}</dd></div>}
      </dl>
      <div className="mt-6">
        {code && state !== "ended" ? <Link href={`/account/tickets/${code}`} className={`${buttonClass("primary")} w-full`}>{live ? "Join now" : "View ticket"}</Link>
          : state === "ended" ? <p className={off}>Event ended</p>
          : state === "closed" ? <p className={off}>Registration is closed</p>
          : !me ? <span aria-hidden className={`${buttonClass("primary")} invisible w-full`}>Attend</span>
          : paid ? (payable ? <Link href={me.signedIn ? `/checkout/events/${slug}` : signupThen(`/checkout/events/${slug}`)} className={`${buttonClass("primary")} w-full`}>Get a ticket</Link> : <Link href="/contact" className={`${buttonClass("primary")} w-full`}>Talk to us</Link>)
          : me.signedIn ? (
            <form action={action}>
              <input type="hidden" name="id" value={id} />
              <button type="submit" disabled={pending} className={`${buttonClass("primary")} w-full`}>{pending ? "Saving your seat…" : "Attend"}</button>
            </form>
          ) : <Link href={signupThen(`/events/${slug}`)} className={`${buttonClass("primary")} w-full`}>Sign up to attend</Link>}
        {res?.error && <p role="alert" className="mt-3 text-sm font-medium text-error">{res.error}</p>}
      </div>
      {state === "open" && !paid && !code && <p className="mt-4 text-sm text-muted">We email your ticket, and remind you before it starts.</p>}
    </aside>
  );
}

/** The main button on a certification page: claim it if it is free, pay for it if not, and neither once it is theirs. `price` is empty when nothing can be charged. */
export function CertAction({ id, slug, paid, price }: { id: string; slug: string; paid: boolean; price: string }) {
  const me = useMe();
  const [state, action, pending] = useActionState(claimCertification, undefined);
  if (!me || (paid && !price)) return null;
  const primary = buttonClass("primary");
  if (me.signedIn && me.certificationIds.includes(id)) return <Link href="/account" className={primary}>You have this. My learning</Link>;
  if (paid) return <Link href={me.signedIn ? `/checkout/certifications/${slug}` : signupThen(`/checkout/certifications/${slug}`)} className={primary}>Get it for {price}</Link>;
  if (!me.signedIn) return <Link href={signupThen(`/certifications/${slug}`)} className={primary}>Sign up to get it free</Link>;
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className={primary}>{pending ? "Adding…" : "Get it free"}</button>
      {state?.error && <p role="alert" className="mt-2 text-sm font-medium text-error">{state.error}</p>}
    </form>
  );
}
