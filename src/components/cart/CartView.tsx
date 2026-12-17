"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Cover, EmptyTile, tileClass } from "@/components/bento/Tiles";
import { useMe } from "@/components/bento/useMe";
import { buttonClass } from "@/components/ui";
import { checkoutFree, type CartLine, type Quote } from "@/lib/cart/actions";
import { clearCart, removeFromCart } from "@/lib/cart/store";
import { formatInr } from "@/lib/format";
import { KIND, Totals, darkTile, priceLabel, useQuote } from "./shared";

const textLink = "font-semibold text-ink underline underline-offset-4 hover:text-brand-text";
const why = (l: CartLine) => ({
  ok: null,
  owned: <>You already have this. <Link href="/account" className={textLink}>Open My learning</Link></>,
  closed: <>Registration is closed, so this is left out of your total.</>,
  full: <>All seats are taken, so this is left out of your total.</>,
  on_request: <>The price is on request. <Link href="/contact" className={textLink}>Talk to us</Link></>,
  unavailable: <>This is no longer available. Remove it to tidy your cart.</>,
})[l.status];

function Line({ l, disabled }: { l: CartLine; disabled: boolean }) {
  const ok = l.status === "ok";
  const title = l.title || "An item that was taken down";
  const reason = why(l);
  return (
    <li className={`${tileClass} grid grid-cols-[5.5rem_1fr] gap-x-4 p-3 sm:grid-cols-[8.5rem_1fr]`}>
      <Cover path={l.image} sizes="140px" className={`min-h-[5.5rem] rounded-[var(--radius)] ${ok ? "" : "opacity-45 grayscale"}`} />
      <div className="flex min-w-0 flex-col justify-between gap-1 py-1 sm:flex-row sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-balance text-lg font-bold leading-snug tracking-[-0.02em] sm:text-xl">
            {l.slug && l.status !== "unavailable" ? <Link href={`${KIND[l.kind].base}/${l.slug}`} className="underline-offset-4 hover:underline">{title}</Link> : title}
          </h2>
          <p className="mt-1 text-sm text-muted">{KIND[l.kind].label}</p>
          {reason && <p className="mt-2 text-sm text-muted">{reason}</p>}
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end sm:pr-2">
          {ok ? (
            <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums sm:flex-col sm:items-end">
              <span className="text-lg font-bold">{priceLabel(l.price)}</span>
              {l.list !== null && <span className="text-sm text-muted line-through"><span className="sr-only">Was </span>{formatInr(l.list)}</span>}
            </p>
          ) : <span />}
          <button type="button" disabled={disabled} onClick={() => removeFromCart(l.id)} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted underline underline-offset-4 hover:text-error disabled:opacity-50">
            Remove<span className="sr-only"> {title}</span>
          </button>
        </div>
      </div>
    </li>
  );
}

function Coupon({ quote, code, loading, apply }: { quote: Quote; code: string; loading: boolean; apply: (code: string) => void }) {
  const [draft, setDraft] = useState("");
  if (quote.coupon) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-line pl-4 pr-1" role="status">
        <p className="min-w-0 text-sm"><span className="break-all font-mono font-semibold">{quote.coupon}</span> <span className="text-muted">applied</span></p>
        <button type="button" onClick={() => { setDraft(""); apply(""); }} className="min-h-11 rounded-full px-3 text-sm font-semibold underline underline-offset-4">Remove<span className="sr-only"> coupon code</span></button>
      </div>
    );
  }
  const error = code && !loading ? quote.coupon_error : null;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) apply(draft.trim().toUpperCase()); }}>
      <label htmlFor="coupon" className="text-sm font-semibold">Coupon code</label>
      <div className="mt-2 flex gap-2">
        <input id="coupon" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          aria-invalid={error === "invalid"} aria-describedby="coupon-msg"
          className="min-h-12 min-w-0 flex-1 rounded-full border border-line-strong bg-[#0a0a0a] px-4 font-mono text-[15px] uppercase text-ink aria-[invalid=true]:border-error" />
        <button type="submit" disabled={!draft.trim() || loading} className={`${buttonClass("secondary")} !px-5`}>Apply</button>
      </div>
      <p id="coupon-msg" role="alert" className="text-sm font-medium [&:not(:empty)]:mt-2">
        {error === "login" ? <><Link href="/login?next=%2Fcart" className="underline underline-offset-4">Log in</Link> to use a coupon code.</>
          : error === "invalid" ? <span className="text-error">That code is not valid or has expired. Check it and try again.</span> : null}
      </p>
    </form>
  );
}

const SECTIONS = [
  ["/programs", "Programs", "Courses you work through lesson by lesson."],
  ["/events", "Events", "Workshops and sessions, live or in person."],
  ["/certifications", "Certifications", "Credentials to add to your profile."],
];

export function CartView() {
  const me = useMe();
  const [code, setCode] = useState("");
  const { items, ready, quote, lines, loading, error, retry } = useQuote(code);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState("");
  const [done, setDone] = useState<CartLine[] | null>(null);
  const buyable = lines.filter((l) => l.status === "ok");

  const getAccess = (q: Quote) => {
    setFailed("");
    const granting = buyable;
    start(async () => {
      try {
        const res = await checkoutFree(items, q.coupon ?? "");
        if ("error" in res) { setFailed(res.error); retry(); return; }
        setDone(granting);
        granting.forEach((l) => removeFromCart(l.id));
        window.scrollTo({ top: 0 });
      } catch {
        setFailed("We could not complete this just now. Check your connection and try again.");
      }
    });
  };

  let body: React.ReactNode;
  if (done) {
    body = (
      <div className={`${darkTile} max-w-2xl sm:p-10`} role="status">
        <h2 className="display text-4xl sm:text-5xl">You are in.</h2>
        <p className="mt-3 text-lg text-muted">{done.some((l) => l.kind === "event") ? "Everything is in your account, and we are emailing your event ticket." : "Everything is in your account, ready when you are."}</p>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {done.map((l) => (
            <li key={l.id} className="flex items-baseline justify-between gap-4 py-3">
              <span className="font-semibold">{l.title}</span><span className="shrink-0 text-sm text-muted">{KIND[l.kind].label}</span>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/account" className={buttonClass()}>Go to My learning</Link>
          <Link href="/programs" className={buttonClass("secondary")}>Keep browsing</Link>
        </div>
      </div>
    );
  } else if (!ready || (items.length > 0 && !quote && loading)) {
    body = (
      <div aria-busy="true" className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <span className="sr-only" role="status">Loading your cart</span>
        <div className="space-y-3"><div className="skeleton h-28 !rounded-[var(--radius-lg)]" /><div className="skeleton h-28 !rounded-[var(--radius-lg)]" /></div>
        <div className="skeleton h-64 !rounded-[var(--radius-lg)]" />
      </div>
    );
  } else if (items.length === 0) {
    body = (
      <div>
        <h2 className="display text-3xl sm:text-4xl">Your cart is empty.</h2>
        <p className="mt-3 max-w-xl text-lg text-muted">Add programs, event tickets and certifications, then check out for all of them in one go.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-3">
          {SECTIONS.map(([href, label, text]) => (
            <li key={href}>
              <Link href={href} className={`${tileClass} group flex h-full min-h-32 flex-col justify-between gap-6 p-5 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-brand-text`}>
                <span className="flex items-center justify-between gap-3">
                  <span className="display text-2xl">{label}</span>
                  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-brand-text transition-transform duration-300 group-hover:translate-x-1"><path d="M3 10h14m-5-5 5 5-5 5" /></svg>
                </span>
                <span className="text-[15px] text-muted">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (error || !quote) {
    body = (
      <EmptyTile title="Your cart did not load." body={error}>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={buttonClass()} onClick={retry}>Try again</button>
          <button type="button" className={buttonClass("secondary")} onClick={clearCart}>Empty the cart</button>
        </div>
      </EmptyTile>
    );
  } else {
    const cta = `${buttonClass()} w-full`;
    const busy = loading || pending;
    body = (
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ul className="space-y-3">{lines.map((l) => <Line key={l.id} l={l} disabled={pending} />)}</ul>
        <aside aria-label="Order summary" className={`${darkTile} space-y-6 lg:sticky lg:top-24`}>
          <Coupon quote={quote} code={code} loading={loading} apply={setCode} />
          <div className={`transition-opacity duration-200 ${loading ? "opacity-50" : ""}`}><Totals quote={quote} /></div>
          <div>
            {!buyable.length || !me || busy ? <button type="button" disabled className={cta}>{pending ? "Giving you access…" : "Checkout"}</button>
              : !me.signedIn ? <Link href="/signup?next=%2Fcart" className={cta}>Checkout</Link>
              : quote.total > 0 ? <Link href={quote.coupon ? `/checkout?code=${encodeURIComponent(quote.coupon)}` : "/checkout"} className={cta}>Checkout</Link>
              : <button type="button" className={cta} onClick={() => getAccess(quote)}>Checkout</button>}
            {failed && <p role="alert" className="mt-3 text-sm font-medium text-error">{failed}</p>}
            <p className="mt-3 text-center text-sm text-muted">
              {!buyable.length ? (loading ? "Updating your total…" : "Nothing in your cart can be checked out right now.")
                : me && !me.signedIn ? <>You will make a free account first. Have one already? <Link href="/login?next=%2Fcart" className={textLink}>Log in</Link></>
                : quote.total > 0 ? `You pay ${formatInr(quote.total)} on the next step.` : "Nothing to pay. You get access straight away."}
            </p>
          </div>
        </aside>
      </div>
    );
  }

  const n = items.length;
  return (
    <section className="light-surface min-h-[70dvh] py-10 sm:py-16" aria-labelledby="cart-title">
      <div className="container-x">
        <header className="mb-8 flex flex-wrap items-baseline gap-x-4 gap-y-1 sm:mb-10">
          <h1 id="cart-title" className="display text-4xl sm:text-6xl">Your cart</h1>
          {!done && n > 0 && <p className="text-muted">{n} {n === 1 ? "item" : "items"}</p>}
        </header>
        {body}
      </div>
    </section>
  );
}
