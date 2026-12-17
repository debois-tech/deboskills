"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/(auth)/actions";
import { Logo } from "@/components/Logo";

const icon = (d: string) => (
  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={d} /></svg>
);
const I = {
  home: icon("M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"),
  courses: icon("M12 6C10 4.5 7 4 3 4.5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5v-14C17 4 14 4.500 12 6zm0 0v14"),
  events: icon("M5 5h14v16H5zM5 10h14M9 3v4M15 3v4"),
  certs: icon("M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14L7 21l5-2.500 5 2.500-1.500-7"),
  purchases: icon("M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6"),
  profile: icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6"),
  cart: icon("M3 4h2l2.500 11h10L20 7H6M9 20h.01M17 20h.01"),
  explore: icon("M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.500 8.500l-2 5-5 2 2-5z"),
  admin: icon("M12 3l8 3v6c0 4.500-3.500 7.500-8 9-4.500-1.500-8-4.500-8-9V6z"),
  out: icon("M10 4H4v16h6M15 8l4 4-4 4M19 12H9"),
  bell: icon("M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 0 1-3.400 0"),
  more: icon("M5 12h.01M12 12h.01M19 12h.01"),
};

const pages = [
  { href: "/account", label: "Home", short: "Home", i: I.home },
  { href: "/account/courses", label: "My courses", short: "Courses", i: I.courses },
  { href: "/account/events", label: "Events", short: "Events", i: I.events },
  { href: "/account/certifications", label: "Certifications", short: "Certs", i: I.certs },
  { href: "/account/purchases", label: "Purchases", short: "Purchases", i: I.purchases },
  { href: "/account/profile", label: "Profile", short: "Profile", i: I.profile },
];

const row = "flex min-h-11 w-full items-center gap-3 rounded-[var(--radius)] px-3 text-left text-sm font-semibold text-muted transition-colors hover:bg-forest-3 hover:text-ink aria-[current=page]:bg-forest-3 aria-[current=page]:text-ink [&[aria-current=page]>svg]:text-brand-text";
const round = "relative grid size-11 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink";

/** The signed-in student's frame: sidebar from md up, top bar plus bottom tabs below it. */
export function Shell({ admin, coming, children }: { admin: boolean; coming: number; children: React.ReactNode }) {
  const path = usePathname();
  const on = (href: string) => (href === "/account" ? path === href : path.startsWith(href) || (href === "/account/events" && path.startsWith("/account/tickets")));
  const item = (p: (typeof pages)[number]) => <li key={p.href}><Link href={p.href} aria-current={on(p.href) ? "page" : undefined} className={row}>{p.i}{p.label}</Link></li>;
  const rest = (
    <>
      <li><Link href="/cart" className={row}>{I.cart}Cart</Link></li>
      <li><Link href="/programs" className={row}>{I.explore}Explore</Link></li>
      {admin && <li><Link href="/admin" className={row}>{I.admin}Open the admin</Link></li>}
      <li><form action={signOut}><button type="submit" className={row}>{I.out}Log out</button></form></li>
    </>
  );
  const tabs = [pages[0], pages[1], pages[2], pages[5]];
  const tab = "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted aria-[current=page]:text-brand-text";
  return (
    <div className="min-h-dvh bg-paper text-ink on-dark md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col overflow-y-auto border-r border-line bg-wash p-3 md:flex">
        <Link href="/account" className="mb-6 mt-2 inline-flex min-h-11 items-center px-3"><Logo /></Link>
        <nav aria-label="My account" className="flex flex-1 flex-col">
          <ul className="space-y-1">{pages.map(item)}</ul>
          <ul className="mt-auto space-y-1 border-t border-line pt-3">{rest}</ul>
        </nav>
      </aside>

      <div className="flex min-h-16 items-center justify-between gap-2 px-4 pt-2 md:justify-end md:px-8">
        <Link href="/account" className="inline-flex min-h-11 items-center md:hidden"><Logo /></Link>
        <div className="flex gap-2">
          <Link href="/account/events" className={round}>
            {I.bell}<span className="sr-only">{coming ? `Notifications: ${coming} ${coming === 1 ? "event" : "events"} coming up` : "Notifications: nothing new"}</span>
            {coming > 0 && <span aria-hidden className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-glow" />}
          </Link>
          <Link href="/cart" className={round}>{I.cart}<span className="sr-only">Cart</span></Link>
        </div>
      </div>

      <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:px-8 md:pb-16 md:pt-2">{children}</main>

      <nav aria-label="My account" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-wash pb-[env(safe-area-inset-bottom)] md:hidden">
        {tabs.map((p) => <Link key={p.href} href={p.href} aria-current={on(p.href) ? "page" : undefined} className={tab}>{p.i}{p.short}</Link>)}
        <button type="button" popoverTarget="student-more" aria-current={on(pages[3].href) || on(pages[4].href) ? "page" : undefined} className={tab}>{I.more}More</button>
      </nav>
      {/* A native popover: Escape and tapping outside close it. It lives in the layout, so a tapped link has to close it itself. */}
      <div id="student-more" popover="auto" onClick={(e) => { if ((e.target as Element).closest("a")) e.currentTarget.hidePopover(); }}
        className="inset-auto bottom-[calc(4.25rem+env(safe-area-inset-bottom))] right-2 m-0 w-60 rounded-[var(--radius-lg)] border border-line bg-wash p-2 text-ink shadow-[0_12px_32px_-12px_rgba(0,0,0,0.8)] md:hidden">
        <ul className="space-y-1">{[pages[3], pages[4]].map(item)}{rest}</ul>
      </div>
    </div>
  );
}
