import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { pageParam } from "@/lib/admin/applications-query";
import { searchClause } from "@/lib/admin/leads-query";
import { REGISTRATION_STATUSES } from "@/lib/data/types";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteRegistration, setRegistrationStatus } from "./actions";

export const metadata = { title: "Event registrations" };
const PAGE = 30;
const LABEL: Record<string, string> = { registered: "Registered", attended: "Attended", cancelled: "Cancelled" };
type Row = { id: string; ticket_code: string; name: string; phone: string; email: string; organization: string; status: string; created_at: string; event_title: string; events: { title: string } | null };

export default async function EventRegistrationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireRole(ACCESS.eventRegistrations);
  const sp = await searchParams;
  const eventId = isUuid(sp.event ?? "") ? sp.event! : "";
  const status = (REGISTRATION_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "";
  const q = (sp.q ?? "").replace(/[,()%*\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  const page = pageParam(sp.page);
  const supabase = await serverClient();

  let query = supabase.from("event_registrations").select("id, ticket_code, name, phone, email, organization, status, created_at, event_title, events(title)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (q) query = query.or(searchClause(q));
  if (status) query = query.eq("status", status);
  if (eventId) query = query.eq("event_id", eventId);
  const [{ data, count, error }, events] = await Promise.all([query, supabase.from("events").select("id, title").order("title")]);
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const qs = (p: number) => new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), ...(eventId ? { event: eventId } : {}), ...(p > 1 ? { page: String(p) } : {}) });

  return (
    <>
      <AdminTitle title="Event registrations" lead={`${(count ?? 0).toLocaleString("en-IN")} ${count === 1 ? "registration" : "registrations"} match.`}
        actions={<a href={`/admin/event-registrations/export?${qs(1)}`} className={adminButtonQuiet}>Export participants to CSV</a>} />
      {error && <Notice kind="error">The registrations could not be loaded.</Notice>}
      {sp.saved && <Notice kind="ok">Saved.</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}
      <form method="get" className="mb-8 grid gap-4 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
        <div><label htmlFor="q" className={adminLabel}>Search name, email or phone</label><input id="q" name="q" defaultValue={q} className={adminField} /></div>
        <div><label htmlFor="event" className={adminLabel}>Event</label>
          <select id="event" name="event" defaultValue={eventId} className={adminField}><option value="">All events</option>{(events.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select></div>
        <div><label htmlFor="status" className={adminLabel}>Status</label>
          <select id="status" name="status" defaultValue={status} className={adminField}><option value="">All</option>{REGISTRATION_STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select></div>
        <button type="submit" className={adminButton}>Filter</button>
      </form>
      {rows.length === 0 ? <p className="max-w-xl text-lg text-muted">{q || status || eventId ? "No registrations match these filters." : "No registrations yet."}</p> : (
        <TableWrap label="Event registrations">
          <table className="w-full min-w-[960px] text-[15px]">
            <thead><tr><th className={th}>Person</th><th className={th}>Contact</th><th className={th}>Event</th><th className={th}>Status</th><th className={th}>Registered</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={td}><p className="font-semibold">{r.name}</p>{r.organization && <p className="text-sm text-muted">{r.organization}</p>}{r.ticket_code && <p className="mt-1 font-mono text-xs text-muted">{r.ticket_code}</p>}</td>
                  <td className={td}><p>{r.phone}</p><p className="text-sm text-muted">{r.email}</p></td>
                  <td className={td}>{r.events?.title || r.event_title}</td>
                  <td className={td}><Pill tone={r.status === "attended" ? "good" : "plain"}>{LABEL[r.status] ?? r.status}</Pill></td>
                  <td className={td}>{dateTime(r.created_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      {r.status !== "attended" && <form action={setRegistrationStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="event" value={eventId} /><input type="hidden" name="status" value="attended" /><button type="submit" className={adminButtonQuiet}>Mark attended<span className="sr-only"> {r.name}</span></button></form>}
                      {r.status !== "cancelled" && <form action={setRegistrationStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="event" value={eventId} /><input type="hidden" name="status" value="cancelled" /><button type="submit" className={adminButtonQuiet}>Cancel<span className="sr-only"> {r.name}</span></button></form>}
                      {r.status === "cancelled" && <form action={setRegistrationStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="event" value={eventId} /><input type="hidden" name="status" value="registered" /><button type="submit" className={adminButtonQuiet}>Restore<span className="sr-only"> {r.name}</span></button></form>}
                      <details>
                        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">Delete<span className="sr-only"> {r.name}</span></summary>
                        <form action={deleteRegistration}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="event" value={eventId} /><button type="submit" className="min-h-11 text-sm font-semibold text-error underline underline-offset-4">Yes, delete<span className="sr-only"> {r.name}</span></button></form>
                      </details>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
          {page > 1 ? <Link href={`/admin/event-registrations?${qs(page - 1)}`} className={adminButtonQuiet}>Previous</Link> : <span />}
          <p className="text-sm text-muted">Page {page} of {pages}</p>
          {page < pages ? <Link href={`/admin/event-registrations?${qs(page + 1)}`} className={adminButtonQuiet}>Next</Link> : <span />}
        </nav>
      )}
      <div className="h-16" />
    </>
  );
}
