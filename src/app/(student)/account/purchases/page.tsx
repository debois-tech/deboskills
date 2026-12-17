import type { Metadata } from "next";
import Link from "next/link";
import { tileClass } from "@/components/bento/Tiles";
import { getEnrollments, getTickets } from "@/components/student/data";
import { Empty, Title, day, textLink } from "@/components/student/parts";
import { formatInr } from "@/lib/format";

export const metadata: Metadata = { title: "Purchases" };

const HOW: Record<string, string> = { free: "Free", admin: "Given by admin", razorpay: "Razorpay", test: "Test payment" };

export default async function PurchasesPage() {
  const [{ courses, certs }, tickets] = await Promise.all([getEnrollments(), getTickets()]);
  const paid = (amount: number, source: string) => (amount ? `${formatInr(amount)}, ${HOW[source] ?? source}` : HOW[source] ?? source);
  const rows = [
    ...courses.map((c) => ({ key: c.id, at: c.createdAt, title: c.title, kind: "Course", how: paid(c.amount, c.source), href: `/learn/${c.slug}`, link: "Open course" })),
    ...certs.map((c) => ({ key: c.id, at: c.createdAt, title: c.cert?.name ?? "Certification (no longer listed)", kind: "Certification", how: paid(c.amount, c.source), href: "/account/certifications", link: "Open certifications" })),
    ...tickets.map((t) => ({ key: t.code, at: t.createdAt, title: t.title, kind: "Event ticket", how: t.cancelled ? "Cancelled" : t.code, href: t.open ? `/account/tickets/${t.code}` : "", link: "View ticket" })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <Title lead="Courses, certifications and event tickets on your account, newest first.">Purchases</Title>
      {rows.length ? (
        <ul className={`${tileClass} divide-y divide-line px-5`}>
          {rows.map((r) => (
            <li key={r.key} className="grid gap-x-6 py-3 sm:grid-cols-[1fr_12rem_9rem] sm:items-center">
              <div className="min-w-0">
                <h2 className="font-bold leading-snug">{r.title}</h2>
                <p className="mt-0.5 text-sm text-muted">{r.kind}, {day(r.at)}</p>
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums sm:mt-0">{r.how}</p>
              {r.href ? <Link href={r.href} className={`${textLink} justify-self-start sm:justify-self-end`}>{r.link}</Link> : <span />}
            </li>
          ))}
        </ul>
      ) : <Empty title="No purchases yet" body="Anything you enroll in, buy or book a seat for is listed here with the date and amount." href="/programs" action="Browse programs" />}
    </>
  );
}
