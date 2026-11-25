"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sidebar links. `items` is already filtered to what this admin's role may open. */
export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:overscroll-contain">
      {items.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path === i.href || path.startsWith(i.href + "/");
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[15px] font-semibold transition-colors md:rounded-[var(--radius-sm)] ${active ? "bg-forest-3 text-ink" : "text-muted hover:bg-wash hover:text-ink"}`}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
