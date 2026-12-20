"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { Logo } from "./Logo";
import { useMe } from "./bento/useMe";
import type { Me } from "@/lib/student/me";
import { NOTICE_LABEL } from "@/lib/student/notices";
import type { NavLink } from "@/lib/site-settings";
import { buttonClass } from "./ui";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The bell: events the person holds a ticket for, soonest first. A native popover: outside click and Escape close it. */
function Bell({ notices }: { notices: Extract<Me, { signedIn: true }>["notices"] }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  // A popover opens in the top layer, so it is placed under the bell by hand, kept inside the screen on a phone.
  const place = (e: React.ToggleEvent<HTMLDivElement>) => {
    if (e.newState !== "open" || !btn.current) return;
    const r = btn.current.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    e.currentTarget.style.top = `${r.bottom + 8}px`;
    e.currentTarget.style.right = `${Math.min(vw - r.right, vw - Math.min(288, vw - 24) - 12)}px`;
  };
  return (
    <>
      <button ref={btn} type="button" popoverTarget={id} className="glass-link relative inline-flex size-11 items-center justify-center rounded-full">
        <span className="sr-only">Notifications{notices.length ? `, ${notices.length} new` : ""}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" /></svg>
        {notices.length > 0 && <span aria-hidden className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-[var(--g-accent)]" />}
      </button>
      <div id={id} popover="auto" onBeforeToggle={place} aria-label="Notifications" className="pointer-events-auto fixed inset-auto m-0 w-[min(18rem,calc(100vw-1.5rem))] rounded-[var(--radius-lg)] border border-line bg-wash p-2 text-ink shadow-xl on-dark">
        {notices.length === 0
          ? <p className="p-3 text-sm text-muted">Nothing yet. Events you attend show up here.</p>
          : <ul>{notices.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="block rounded-[var(--radius)] p-3 hover:bg-forest-3">
                  <span className="block text-xs font-semibold text-brand-text">{NOTICE_LABEL[n.kind]}</span>
                  <span className="mt-0.5 block text-sm font-semibold">{n.title}</span>
                </Link>
              </li>
            ))}</ul>}
      </div>
    </>
  );
}

/**
 * Liquid-glass navigation (a web approximation of the material; there is no official Apple CSS for it). The pill reads what is
 * underneath it and switches between dark and light glass so text always sits on the right surface, and it condenses once you scroll.
 */
export function SiteHeader({ items, cta, logoSrc = "" }: { items: NavLink[]; cta: NavLink; logoSrc?: string }) {
  const pathname = usePathname();
  const me = useMe();
  const account: NavLink = !me?.signedIn ? { label: "Log in", href: "/login", external: false } : me.role === "admin" ? { label: "Admin", href: "/admin", external: false } : { label: "My learning", href: "/account", external: false };
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname; // closes automatically on navigation
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenAt((cur) => ((typeof v === "function" ? v(cur === pathname) : v) ? pathname : null));
  const panelId = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  // Tone and condensed state are written straight to data attributes: no re-render on every scroll frame.
  // On a route change the new page starts at the top, so reset the pill without animating it back from the old page's scroll state.
  useIsoLayoutEffect(() => {
    const pill = pillRef.current, host = pill?.parentElement;
    if (!pill || !host) return;
    let raf = 0, settle = 0, trail = 0, sampledAt = 0;
    // Tone sampling (layout read + hit-testing) runs at most every 100ms while scrolling, with one trailing sample so it always settles on the final position.
    const sample = () => {
      trail = 0;
      sampledAt = performance.now();
      const r = pill.getBoundingClientRect();
      // Sample three points across the pill; majority wins. A pixel-edge SVG is decoration, so look just below it instead.
      let lightVotes = 0;
      for (const f of [0.22, 0.5, 0.78]) {
        const x = r.left + r.width * f;
        let el = document.elementsFromPoint(x, r.top + r.height / 2).find((e) => !host.contains(e));
        if (el?.closest("[data-edge]")) el = document.elementsFromPoint(x, r.bottom + 14).find((e) => !host.contains(e));
        if (el?.closest(".light-surface")) lightVotes++;
      }
      host.dataset.tone = lightVotes >= 2 ? "light" : "dark";
    };
    const update = () => {
      raf = 0;
      host.dataset.scrolled = window.scrollY > 24 ? "true" : "false";
      const wait = 100 - (performance.now() - sampledAt);
      if (wait <= 0) sample();
      else if (!trail) trail = window.setTimeout(sample, wait);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    pill.dataset.instant = "";
    host.dataset.scrolled = "false";
    settle = requestAnimationFrame(() => {
      update();
      settle = requestAnimationFrame(() => { delete pill.dataset.instant; });
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (trail) clearTimeout(trail);
      if (settle) cancelAnimationFrame(settle);
      delete pill.dataset.instant;
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenAt(null); btnRef.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));
  const link = (n: NavLink, mobile = false) => {
    const active = !n.external && isActive(n.href);
    const cls = `${mobile ? "block px-4 py-3 text-base" : "px-3.5 py-2.5 text-[13.5px]"} rounded-full font-semibold tracking-[-0.01em] transition-[background-color,color] duration-200 ${active ? "glass-active" : "glass-link"}`;
    // A menu item can point off the site; those open in a new tab and say so.
    return n.external
      ? <a key={n.href + n.label} href={n.href} target="_blank" rel="noopener noreferrer" className={cls}>{n.label}<span className="sr-only"> (opens in a new tab)</span></a>
      : <Link key={n.href + n.label} href={n.href} aria-current={active ? "page" : undefined} className={cls}>{n.label}</Link>;
  };

  return (
    <header data-tone="dark" data-scrolled="false" className="glass-host pointer-events-none sticky top-0 z-50 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
      <div ref={pillRef} className="glass-pill pointer-events-auto relative mx-auto flex items-center justify-between gap-4 rounded-full pl-5 pr-2">
        <Link href="/" className="inline-flex min-h-11 shrink-0 items-center text-[var(--g-fg)]">
          <Logo src={logoSrc} />
          <span className="sr-only">, home</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {items.map((n) => link(n))}
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-2">
          {me?.signedIn && <Bell key={pathname} notices={me.notices} />}
          <Link href={account.href} className="glass-link hidden whitespace-nowrap rounded-full px-3.5 py-2 text-[13.5px] font-semibold lg:inline-flex">{account.label}</Link>
          <span className={me?.signedIn ? "hidden" : "hidden sm:block"}>
            <Link href={cta.href} onClick={() => track("click_apply_now", { cta_id: "header", destination: cta.href })}
                  className={`${buttonClass("primary")} !min-h-11 !px-4 !py-1.5 !text-[13.5px]`}>
              {cta.label}
            </Link>
          </span>
          <button
            ref={btnRef} type="button" aria-expanded={open} aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
            className="glass-link inline-flex size-11 items-center justify-center rounded-full lg:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M4 4l12 12M16 4L4 16" /> : <path d="M3 5h14M3 10h14M3 15h14" />}
            </svg>
          </button>
        </div>
      </div>
      {/* Takes the tap that closes the menu, so the page underneath does not get it. */}
      {open && <div aria-hidden onClick={() => setOpen(false)} className="pointer-events-auto fixed inset-0 -z-10 lg:hidden" />}
      <div id={panelId} hidden={!open} className="glass-panel pointer-events-auto absolute inset-x-3 top-[var(--header-bottom)] rounded-[var(--radius-lg)] p-3 sm:inset-x-5 lg:hidden">
        <nav aria-label="Mobile primary" className="flex flex-col">
          {items.map((n) => link(n, true))}
          {link(account, true)}
          {!me?.signedIn && <Link href={cta.href} onClick={() => track("click_apply_now", { cta_id: "mobile_menu", destination: cta.href })} className={`${buttonClass("primary")} mt-3`}>{cta.label}</Link>}
        </nav>
      </div>
    </header>
  );
}
