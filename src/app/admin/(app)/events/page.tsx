import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { EVENT_PHASE_LABEL, EVENT_TYPE_LABEL, type EventPhase, type EventType } from "@/lib/data/types";
import { formatDateTime } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";
import { setEventState } from "./actions";

export const metadata = { title: "Events" };
type Row = { id: string; slug: string; title: string; type: EventType; status: string; phase: EventPhase; starts_at: string | null; capacity: number | null };

export default async function EventsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.events);
  const { saved, error } = await searchParams;
  const supabase = await serverClient();
  const [{ data }, regs] = await Promise.all([
    supabase.from("events").select("id, slug, title, type, status, phase, starts_at, capacity").order("starts_at", { ascending: false, nullsFirst: true }),
    supabase.from("event_registrations").select("event_id, status").neq("status", "cancelled").limit(20000),
  ]);
  const rows = (data ?? []) as Row[];
  const taken = new Map<string, number>();
  for (const r of regs.data ?? []) if (r.event_id) taken.set(r.event_id, (taken.get(r.event_id) ?? 0) + 1);

  return (
    <>
      <AdminTitle title="Events" lead="Only Published events appear on the website; people can register only while the state is Registration open." actions={<Link href="/admin/events/new" className={adminButton}>New event</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 ? <p className="max-w-xl border-t-2 border-ink pt-6 text-lg text-muted">No events yet.</p> : (
        <TableWrap label="Events">
          <table className="w-full min-w-[920px] text-[15px]">
            <thead><tr><th className={th}>Event</th><th className={th}>When</th><th className={th}>Status</th><th className={th}>State</th><th className={th}>Seats</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={td}><p className="font-semibold">{r.title}</p><p className="text-sm text-muted">{EVENT_TYPE_LABEL[r.type]}, /events/{r.slug}</p></td>
                  <td className={td}>{r.starts_at ? formatDateTime(r.starts_at) : <span className="text-muted">Date to be announced</span>}</td>
                  <td className={td}><Pill tone={r.status === "published" ? "good" : "plain"}>{r.status[0].toUpperCase() + r.status.slice(1)}</Pill></td>
                  <td className={td}>{EVENT_PHASE_LABEL[r.phase]}</td>
                  <td className={td}>{taken.get(r.id) ?? 0}{r.capacity != null ? ` of ${r.capacity}` : ""}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/events/${r.id}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {r.title}</span></Link>
                      <form action={setEventState}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={r.status === "published" ? "draft" : "published"} />
                        <button type="submit" className={adminButtonQuiet}>{r.status === "published" ? "Unpublish" : "Publish"}<span className="sr-only"> {r.title}</span></button></form>
                      {r.phase !== "completed" && (
                        <form action={setEventState}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="phase" value={r.phase === "registration_open" ? "registration_closed" : "registration_open"} />
                          <button type="submit" className={adminButtonQuiet}>{r.phase === "registration_open" ? "Close" : "Open"} registration<span className="sr-only"> for {r.title}</span></button></form>
                      )}
                      {r.phase !== "completed" && (
                        <form action={setEventState}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="phase" value="completed" /><button type="submit" className={adminButtonQuiet}>Mark completed<span className="sr-only"> {r.title}</span></button></form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <div className="h-16" />
    </>
  );
}
