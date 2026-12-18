"use client";
import { useMe } from "./bento/useMe";
import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { buttonClass } from "./ui";

/**
 * In-page navigation for long program pages. It is fixed (not in the flow) so it never sits between a page hero and the first
 * pixel edge, and it only appears once the hero has scrolled out of view. Scroll-spy uses one IntersectionObserver.
 * Before hydration it is simply not shown; every section is still reachable by scrolling.
 */
export function StickySubnav({ items, applyHref }: { items: { id: string; label: string }[]; applyHref: string }) {
  const me = useMe();
  const [show, setShow] = useState(false);
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const hero = document.querySelector(".hero");
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { threshold: 0, rootMargin: "-80px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-30% 0px -55% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page" hidden={!show} className="fixed inset-x-0 top-[4.75rem] z-40 px-3 sm:px-5">
      <div className="glass-host mx-auto flex max-w-[1020px] items-center gap-2 rounded-full pl-2 pr-1.5" data-tone="dark" style={{ background: "var(--g-bg)", border: "1px solid var(--g-edge)", backdropFilter: "blur(22px) saturate(180%)", WebkitBackdropFilter: "blur(22px) saturate(180%)" }}>
        <ul className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto py-1 [scrollbar-width:none]">
          {items.map((i) => (
            <li key={i.id} className="shrink-0">
              <a href={`#${i.id}`} aria-current={active === i.id ? "true" : undefined}
                 className={`inline-flex min-h-9 items-center rounded-full px-3.5 text-[13.5px] font-semibold ${active === i.id ? "glass-active" : "glass-link"}`}>{i.label}</a>
            </li>
          ))}
        </ul>
        {!(me?.signedIn && applyHref.startsWith("/signup")) && <Link href={applyHref} onClick={() => track("click_apply_now", { cta_id: "subnav", destination: applyHref })} className={`${buttonClass("primary")} !min-h-9 shrink-0 !px-4 !py-1.5 !text-[13.5px]`}>Apply now</Link>}
      </div>
    </nav>
  );
}
