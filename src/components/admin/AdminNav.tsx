"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** The icon rail: a letter mark over a short label. A row that scrolls sideways on phones, a column from md up. */
export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:min-h-0 md:w-full md:flex-1 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:overscroll-contain">
      {items.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path === i.href || path.startsWith(i.href + "/");
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={`group flex min-w-[5.25rem] shrink-0 flex-col items-center gap-1.5 rounded-[var(--radius)] px-1 py-2 text-center text-[11px] font-semibold leading-tight transition-colors md:min-w-0 ${active ? "bg-forest-3 text-ink" : "text-muted hover:bg-wash hover:text-ink"}`}>
            <span aria-hidden className={`grid size-9 place-items-center rounded-[var(--radius-sm)] text-sm ${active ? "bg-glow text-forest" : "bg-wash"}`}>{i.label[0]}</span>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
