import Link from "next/link";
import type { ReactNode } from "react";
import { Cover, chipClass, tileClass } from "@/components/bento/Tiles";
import { buttonClass } from "@/components/ui";
import { NOTICE_LABEL } from "@/lib/student/notices";
import type { Course, Ticket } from "./data";

const ist = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-IN", { ...o, timeZone: "Asia/Kolkata" });
export const day = (iso: string) => ist(iso, { dateStyle: "medium" });
export const textLink = "inline-flex min-h-11 items-center text-sm font-semibold text-brand-text underline-offset-4 hover:underline";

export function Title({ children, lead }: { children: ReactNode; lead?: string }) {
  return (
    <header className="mb-7">
      <h1 className="display text-3xl sm:text-4xl">{children}</h1>
      {lead && <p className="mt-2 text-muted">{lead}</p>}
    </header>
  );
}

export function Block({ title, href, link, children }: { title: string; href?: string; link?: string; children: ReactNode }) {
  return (
    <div className="mt-10 first:mt-0">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-4">
        <h2 className="display text-xl sm:text-2xl">{title}</h2>
        {href && <Link href={href} className={textLink}>{link}</Link>}
      </div>
      {children}
    </div>
  );
}

export function Empty({ title, body, href, action, as: H = "h2" }: { title: string; body: string; href: string; action: string; as?: "h2" | "h3" }) {
  return (
    <div className={`${tileClass} flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}>
      <div>
        <H className="text-lg font-bold">{title}</H>
        <p className="mt-1 max-w-[52ch] text-sm text-muted">{body}</p>
      </div>
      <Link href={href} className={`${buttonClass()} !min-h-11 shrink-0 !py-2`}>{action}</Link>
    </div>
  );
}

export function Courses({ items }: { items: Course[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((c) => {
        const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
        return (
          <li key={c.id} className={`${tileClass} relative grid grid-cols-[5.5rem_1fr] items-center gap-4 p-3 transition-colors hover:border-line-strong sm:grid-cols-[9rem_1fr_auto] sm:gap-5`}>
            <Cover path={c.image} sizes="144px" className="h-20 rounded-[var(--radius)]" />
            <div className="min-w-0">
              <h3 className="text-base font-bold leading-snug sm:text-lg">
                <Link href={`/learn/${c.slug}`} className="after:absolute after:inset-0 after:rounded-[var(--radius-lg)]">{c.title}</Link>
              </h3>
              {c.total ? (
                <>
                  <div role="progressbar" aria-label={`${c.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="mt-2.5 h-1.5 max-w-sm overflow-hidden rounded-full bg-forest-3">
                    <div className="h-full rounded-full bg-glow" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs tabular-nums text-muted">{c.done} of {c.total} {c.total === 1 ? "lesson" : "lessons"}, {pct}%</p>
                </>
              ) : <p className="mt-1.5 text-xs text-muted">Lessons have not been added yet</p>}
            </div>
            <span aria-hidden className="hidden pr-3 text-sm font-semibold text-brand-text sm:block">{c.total > 0 && c.done === c.total ? "Review" : c.done ? "Resume" : "Start"}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Tickets({ items }: { items: Ticket[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((t) => (
        <li key={t.code} className={`${tileClass} relative flex items-center gap-4 p-3 ${t.open ? "transition-colors hover:border-line-strong" : ""}`}>
          <span aria-hidden className={`grid size-16 shrink-0 place-content-center rounded-[var(--radius)] bg-forest-3 text-center ${t.upcoming ? "text-brand-text" : "text-muted"}`}>
            {t.startsAt ? (
              <><span className="block text-xl font-bold leading-none tabular-nums">{ist(t.startsAt, { day: "numeric" })}</span><span className="mt-1 block text-xs font-semibold">{ist(t.startsAt, { month: "short" })}</span></>
            ) : <span className="text-xs font-semibold">TBA</span>}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold leading-snug">
              {t.open ? <Link href={`/account/tickets/${t.code}`} className="after:absolute after:inset-0 after:rounded-[var(--radius-lg)]">{t.title}</Link> : t.title}
            </h3>
            <p className="mt-0.5 text-sm text-muted">
              {t.startsAt ? ist(t.startsAt, { weekday: "short", day: "numeric", month: "short", year: t.upcoming ? undefined : "numeric", hour: "numeric", minute: "2-digit" }) : "Date to be announced"}
              {t.venue && `, ${t.venue}`}
            </p>
            {!t.open && !t.cancelled && <p className="mt-0.5 text-xs text-muted">This event is no longer listed.</p>}
          </div>
          {t.kind && t.kind !== "upcoming" && <span className={`${chipClass} shrink-0 !border-brand-text !text-brand-text`}>{NOTICE_LABEL[t.kind]}</span>}
        </li>
      ))}
    </ul>
  );
}
