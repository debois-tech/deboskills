"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

/** The admin menu. Behind a menu button on phones, a column from md up. `children` sits under the links and folds away with them. */
export function AdminNav({ items, children }: { items: { href: string; label: string }[]; children?: ReactNode }) {
  const path = usePathname();
  // Open on this path only, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  // Any admin screen without an item of its own is reached through Site content.
  const current = path === "/admin" ? path : (items.find((i) => i.href !== "/admin" && (path === i.href || path.startsWith(i.href + "/")))?.href ?? "/admin/site");
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpenOn(open ? null : path)}
        className="absolute right-3 top-3 inline-flex min-h-11 max-w-[60%] items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-semibold text-ink md:hidden">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <path d={open ? "M4 4l8 8M12 4l-8 8" : "M2 4h12M2 8h12M2 12h12"} />
        </svg>
        <span className="sr-only">Menu, </span>
        <span className="truncate">{items.find((i) => i.href === current)?.label ?? "Menu"}</span>
      </button>
      <div id="admin-menu" className={`${open ? "flex" : "hidden"} flex-col gap-4 md:flex md:min-h-0 md:w-full md:flex-1`}>
        <nav aria-label="Admin" className="flex flex-col gap-1 md:min-h-0 md:w-full md:flex-1 md:overflow-y-auto md:overflow-x-hidden md:overscroll-contain md:[scrollbar-color:var(--line)_transparent] md:[scrollbar-width:thin]">
          {items.map((i) => {
            const active = i.href === current;
            return (
              <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined} onClick={() => setOpenOn(null)}
                className={`relative flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-[var(--radius-sm)] px-3 text-sm font-semibold transition-colors md:min-h-10 ${active ? "bg-wash text-ink before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-glow" : "text-muted hover:bg-wash/60 hover:text-ink"}`}>
                {i.label}
              </Link>
            );
          })}
        </nav>
        {children}
      </div>
    </>
  );
}
