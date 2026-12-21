"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { buttonClass } from "@/components/ui";
import { attendEvent, claimCertification, enrollFree } from "@/lib/student/actions";
import { openTalk } from "@/lib/talk";
import { Icon } from "@/components/icons";
import { raisedClass } from "./Tiles";
import { resetMe, useMe } from "./useMe";

/** Enrolling, taking a seat or claiming changes what /api/me says, so the next lookup (after the redirect) must not come from memory. */
const fresh = <A extends unknown[], R>(fn: (...a: A) => Promise<R>) => (...a: A) => { resetMe(); return fn(...a); };
const wide = `${buttonClass("primary")} w-full sm:w-auto`;
/** The floating bar at the bottom of a program page: the same frame whether it shows a price or just a question. */
const BAR = "pointer-events-auto mb-[max(0.75rem,env(safe-area-inset-bottom))] w-[min(40rem,100%-1.5rem)] self-center rounded-[var(--radius-lg)] border border-line bg-wash pr-2 text-ink shadow-[0_14px_40px_-14px_rgba(0,0,0,0.75)] on-dark";
/** "Talk to us": opens the popup form. Without JavaScript, or on a modified click (new tab), it is an ordinary link to the contact form. */
function TalkLink({ href, className }: { href: string; className: string }) {
  return <Link href={href} className={className} onClick={(e) => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); openTalk(); }}>Talk to us</Link>;
}
const signupThen = (path: string) => `/signup?next=${encodeURIComponent(path)}`;

/** Children are for visitors: hidden once we know someone is signed in. */
export function GuestOnly({ children, otherwise = null }: { children: React.ReactNode; otherwise?: React.ReactNode }) {
  return useMe()?.signedIn ? otherwise : children;
}

/** Publishes the bar's height as --bar-h on <html>, so the floating chat button can sit above it whatever its size. */
function useBarHeight(ref: React.RefObject<HTMLElement | null>, key: unknown) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty("--bar-h", `${el.offsetHeight + 8}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => { ro.disconnect(); root.style.removeProperty("--bar-h"); };
  }, [ref, key]);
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
  const [state, action, pending] = useActionState(fresh(enrollFree), undefined);
  const barRef = useRef<HTMLDivElement>(null);
  useBarHeight(barRef, talkOnly);
  if (talkOnly) {
    return (
      // The same bar as a priced program, with a line of context instead of a price: a lone full-colour pill read as a stray sticker.
      <div className="pointer-events-none sticky bottom-0 z-40 flex h-0 flex-col justify-end">
        <div ref={barRef} className={`${BAR} flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2 pl-5`}>
          <p className="min-w-0 flex-1 text-sm font-semibold">Questions about this program?</p>
          <TalkLink href={talkHref} className={`${buttonClass("primary")} whitespace-nowrap`} />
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
    primary = <span className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap px-4 text-ui font-semibold text-muted">Registration is closed</span>;
  } else if (paid) {
    primary = <TalkLink href={talkHref} className={cls} />;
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
      <div ref={barRef} className={`${BAR} py-2 pl-5`}>
        {state?.error && <p role="alert" className="pb-2 text-sm font-medium text-error">{state.error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:flex-nowrap">
          <p className="text-h4 font-bold leading-tight">{price}{listPrice && <span className="ml-2 text-sm font-medium text-muted line-through"><span className="sr-only">Was </span>{listPrice}</span>}</p>
          <div className="flex w-full gap-2 sm:w-auto">
            {showTalk && <TalkLink href={talkHref} className={`${buttonClass("secondary")} flex-1 whitespace-nowrap sm:flex-none`} />}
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
  const [res, action, pending] = useActionState(fresh(attendEvent), undefined);
  const code = me?.signedIn ? me.tickets[id] : undefined;
  const primary = `${buttonClass("primary")} w-full`;
  const off = "inline-flex min-h-12 w-full items-center justify-center rounded-full bg-tint px-6 text-ui font-semibold text-muted";
  return (
    <aside aria-label="Attend this event" className={`${raisedClass} p-5 sm:p-6 lg:sticky lg:top-[calc(var(--header-bottom)+0.75rem)]`}>
      <p className="display text-h2">{price}</p>
      <dl className="mt-4 space-y-4 border-t border-line-soft pt-4 text-ui">
        <div><dt className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Icon name="calendar" />When</dt><dd className="mt-0.5 font-semibold">{when}</dd></div>
        {where && <div><dt className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Icon name="place" />Where</dt><dd className="mt-0.5 font-semibold">{where}</dd></div>}
        {deadline && state !== "ended" && <div><dt className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Icon name="deadline" />Register by</dt><dd className="mt-0.5 font-semibold">{deadline}</dd></div>}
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
  const [state, action, pending] = useActionState(fresh(claimCertification), undefined);
  const primary = buttonClass("primary");
  if (talkOnly) return <TalkLink href={talkHref} className={primary} />;
  if (!me) return null;
  if (me.signedIn && me.certificationIds.includes(id)) return <Link href="/account/certifications" className={primary}>You have this. View it</Link>;
  if (paid) {
    if (!price) return null;
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p className="display text-h2">{price}</p>
        <TalkLink href={talkHref} className={primary} />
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
