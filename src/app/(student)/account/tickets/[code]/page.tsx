import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { Cover } from "@/components/bento/Tiles";
import { buttonClass } from "@/components/ui";
import { SITE } from "@/content/site";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { formatDateTime } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your ticket", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Row = { title: string; slug: string; starts_at: string | null; ends_at: string | null; venue: string | null; banner_path: string | null; event_resources: { title: string; url: string }[] | null };
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");

export default async function TicketPage({ params }: { params: Promise<{ code: string }> }) {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const { code } = await params;
  const sb = await serverClient();
  const { data } = await sb.from("event_registrations").select("event_id, events(title, slug, starts_at, ends_at, venue, banner_path, event_resources(title, url))").eq("ticket_code", code).eq("user_id", user.userId).neq("status", "cancelled").maybeSingle();
  const e = (Array.isArray(data?.events) ? data.events[0] : data?.events) as Row | null | undefined;
  if (!data || !e) notFound();
  // Row Level Security returns the join link only to admins and to people holding a ticket for this event.
  const [{ data: secret }, qr] = await Promise.all([
    sb.from("event_secrets").select("join_url").eq("event_id", data.event_id).maybeSingle(),
    QRCode.toDataURL(code, { margin: 1, width: 320 }),
  ]);
  const join = secret?.join_url as string | undefined;
  const calendar = e.starts_at && `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: e.title, location: e.venue ?? "", details: `${SITE.url}/account/tickets/${code}`,
    dates: `${stamp(e.starts_at)}/${stamp(e.ends_at ?? new Date(+new Date(e.starts_at) + 3600_000).toISOString())}`,
  })}`;

  return (
    <section aria-labelledby="ticket-title">
      <div className="mx-auto max-w-xl">
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-wash">
          <Cover path={e.banner_path ?? ""} priority className="h-44" />
          <div className="p-6 sm:p-8">
            <p className="text-sm font-semibold text-brand-text">Your seat is saved</p>
            <h1 id="ticket-title" className="display mt-2 text-3xl sm:text-4xl">{e.title}</h1>
            <dl className="mt-6 space-y-3">
              <div><dt className="text-sm text-muted">When</dt><dd className="font-semibold">{e.starts_at ? `${formatDateTime(e.starts_at)} (India time)` : "Date to be announced"}</dd></div>
              {e.venue && <div><dt className="text-sm text-muted">Where</dt><dd className="font-semibold">{e.venue}</dd></div>}
              <div><dt className="text-sm text-muted">Name</dt><dd className="font-semibold">{user.fullName || user.email}</dd></div>
            </dl>
          </div>
          <div aria-hidden className="border-t-2 border-dashed border-line-strong" />
          <div className="flex flex-col items-center p-6 sm:p-8">
            {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL, nothing for next/image to optimise */}
            <img src={qr} alt={`QR code for ticket ${code}`} width={160} height={160} className="rounded-[var(--radius)] bg-white" />
            <p className="mt-3 font-mono text-sm font-semibold">{code}</p>
            <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              {join && <a href={join} target="_blank" rel="noopener noreferrer" className={buttonClass()}>Join the session<span className="sr-only"> (opens in a new tab)</span></a>}
              {calendar && <a href={calendar} target="_blank" rel="noopener noreferrer" className={buttonClass(join ? "secondary" : "primary")}>Add to calendar<span className="sr-only"> (opens in a new tab)</span></a>}
            </div>
          </div>
        </div>
        {(e.event_resources ?? []).length > 0 && (
          <div className="mt-4 rounded-[var(--radius-lg)] border border-line bg-wash p-6">
            <h2 className="display text-xl">Recordings and resources</h2>
            <ul className="mt-3 divide-y divide-line">
              {(e.event_resources ?? []).map((r, i) => <li key={i}><a href={r.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center font-semibold underline-offset-4 hover:underline">{r.title}<span className="sr-only"> (opens in a new tab)</span></a></li>)}
            </ul>
          </div>
        )}
        <p className="mt-6 text-center"><Link href="/account/events" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">All your events</Link></p>
      </div>
    </section>
  );
}
