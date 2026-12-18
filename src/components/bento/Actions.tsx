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
export function BuyBar({ id, slug, price, listPrice, paid, open, talkHref, talkOnly = false }: {
  id: string; slug: string; price: string; listPrice?: string; paid: boolean;
  /** false once the registration deadline has passed or no batch is taking people */
  open: boolean;
  talkHref: string;
  /** true = show only "Talk to us" (no price) */
  talkOnly?: boolean;
}) {
  const me = useMe();
  const [state, action, pending] = useActionState(enrollFree, undefined);
  if (talkOnly) {
    return (
      <div className="pointer-events-none sticky bottom-0 z-40 flex h-0 flex-col justify-end">
        <div className="pointer-events-auto mx-auto mb-[max(0.75rem,env(safe-area-inset-bottom))] w-[min(24rem,calc(100%-1.5rem))]">
          <Link href={talkHref} className={`${buttonClass("primary")} w-full whitespace-nowrap shadow-[0_12px_40px_-12px_rgba(0,0,0,0.55)]`}>Talk to us</Link>
        </div>
      </div>
    );
  }
  const enrolled = Boolean(me?.signedIn && me.programIds.includes(id));
  const cls = `${wide} flex-1 whitespace-nowrap`;
  const showTalk = !(paid && open && me !== null && !enrolled);
  let primary: React.ReactNode;
  if (!me) {
    // Wait for the session before choosing, keeping the bar's width steady.
    primary = <span aria-hidden className={`${cls} invisible`}>{open ? (paid ? "Talk to us" : "Enroll now") : "Registration is closed"}</span>;
  } else if (enrolled) {
    primary = <Link href={`/learn/${slug}`} className={cls}>Continue learning</Link>;
  } else if (!open) {
    primary = <span className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap px-4 text-[15px] font-semibold text-[#a3a3a3]">Registration is closed</span>;
  } else if (paid) {
    primary = <Link href={talkHref} className={cls}>Talk to us</Link>;
  } else if (!me.signedIn) {
    primary = <Link href={signupThen(`/programs/${slug}`)} className={cls}>Sign up to enroll</Link>;
  } else {
    primary = (
      <form action={action} className="flex flex-1">
        <input type="hidden" name="id" value={id} /><input type="hidden" name="slug" value={slug} />
        <button type="submit" disabled={pending} className={cls}>{pending ? "Enrolling…" : "Enroll now"}</button>
      </form>
    );
  }
  return (
    // No height of its own (the bar hangs upwards from it), so it never leaves an empty strip above the footer.
    <div className="pointer-events-none sticky bottom-0 z-40 flex h-0 flex-col justify-end">
      <div className="pointer-events-auto mx-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] w-[min(48rem,100%-1.5rem)] self-center rounded-[2rem] border border-[#2e2e2e] bg-[#141414] p-2 text-[#fafafa] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)] on-dark">
        {state?.error && <p role="alert" className="px-4 pb-2 pt-1 text-sm font-medium text-[#ff8a80]">{state.error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
          <p className="pl-4 text-lg font-bold">{price}{listPrice && <span className="ml-2 text-sm font-medium text-[#a3a3a3] line-through"><span className="sr-only">Was </span>{listPrice}</span>}</p>
          <div className="flex w-full gap-2 sm:w-auto">
            {showTalk && <Link href={talkHref} className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full border border-[#6b6b6b] px-5 text-[15px] font-semibold hover:border-[#4aae5e] sm:flex-none">Talk to us</Link>}
            {primary}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The Attend card on an event page. All events are free for now, so a signed-in student takes a seat directly. */
export function AttendCard({ id, slug, price, when, where, deadline, state, live }: {
  id: string; slug: string; price: string; when: string; where: string; deadline: string;
  state: "open" | "soon" | "closed" | "ended"; live: boolean;
}) {
  const me = useMe();
  const [res, action, pending] = useActionState(attendEvent, undefined);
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
          : !me ? <span aria-hidden className={`${primary} invisible`}>Attend</span>
          : !me.signedIn ? <Link href={signupThen(`/events/${slug}`)} className={primary}>Sign up to attend</Link>
          : (
            <form action={action}>
              <input type="hidden" name="id" value={id} />
              <button type="submit" disabled={pending} className={primary}>{pending ? "Saving your seat…" : "Attend"}</button>
            </form>
          )}
        {res?.error && <p role="alert" className="mt-3 text-sm font-medium text-error">{res.error}</p>}
      </div>
      {state === "open" && !code && <p className="mt-4 text-sm text-muted">We email your ticket, and remind you before it starts.</p>}
    </aside>
  );
}

/** The main button on a certification page. `price` is empty when nothing can be charged, and it is the only place the price shows. */
export function CertAction({ id, slug, paid, price, talkOnly = false, talkHref = "/contact" }: { id: string; slug: string; paid: boolean; price: string; talkOnly?: boolean; talkHref?: string }) {
  const me = useMe();
  const [state, action, pending] = useActionState(claimCertification, undefined);
  const primary = buttonClass("primary");
  if (talkOnly) return <Link href={talkHref} className={primary}>Talk to us</Link>;
  if (!me) return null;
  if (me.signedIn && me.certificationIds.includes(id)) return <Link href="/account/certifications" className={primary}>You have this. View it</Link>;
  if (paid) {
    if (!price) return null;
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p className="display text-3xl sm:text-4xl">{price}</p>
        <Link href={talkHref} className={primary}>Talk to us</Link>
      </div>
    );
  }
  if (!me.signedIn) return <Link href={signupThen(`/certifications/${slug}`)} className={primary}>Sign up to get it free</Link>;
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className={primary}>{pending ? "Adding…" : "Get it free"}</button>
      {state?.error && <p role="alert" className="mt-2 text-sm font-medium text-error">{state.error}</p>}
    </form>
  );
}
