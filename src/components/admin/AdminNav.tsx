"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** The admin menu. A row that scrolls sideways on phones, a column from md up. */
export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:min-h-0 md:w-full md:flex-1 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:overscroll-contain">
      {items.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path === i.href || path.startsWith(i.href + "/");
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-[var(--radius-sm)] px-3 text-sm font-semibold transition-colors md:min-h-10 ${active ? "bg-glow text-forest" : "text-muted hover:bg-wash hover:text-ink"}`}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
