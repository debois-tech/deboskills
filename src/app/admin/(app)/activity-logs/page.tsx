import Link from "next/link";
import { AdminTitle, EmptyState, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, dateTime, td, th } from "@/components/admin/ui";
import { pageParam } from "@/lib/admin/applications-query";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Activity log" };
const PAGE = 50;
type Row = { id: string; action: string; entity: string; entity_id: string; summary: string; created_at: string; actor: { full_name: string; email: string } | null };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ActivityLogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(ACCESS.activityLogs);
  const sp = await searchParams;
  const page = pageParam(sp.page);
  // Entity names are plain words; the action text is searched with ILIKE, so its pattern characters are dropped.
  const entity = /^[a-z_]{1,40}$/.test(one(sp.entity)) ? one(sp.entity) : "";
  const action = one(sp.action).replace(/[%\\,()*:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);

  let q = (await serverClient()).from("activity_logs")
    .select("id, action, entity, entity_id, summary, created_at, actor:profiles!actor_id(full_name, email)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (entity) q = q.eq("entity", entity);
  if (action) q = q.ilike("action", `%${action}%`);
  const { data, count } = await q;
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const link = (p: number) => `/admin/activity-logs?${new URLSearchParams({ ...(entity ? { entity } : {}), ...(action ? { action } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <AdminTitle title="Activity log" lead={`${(count ?? 0).toLocaleString("en-IN")} ${count === 1 ? "entry" : "entries"}${entity || action ? " match" : ""}. Newest first. Entries cannot be edited or deleted.`} />

      <form method="get" className="mb-8 grid gap-4 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <div><label htmlFor="entity" className={adminLabel}>What it was about</label><input id="entity" name="entity" defaultValue={entity} placeholder="program, lead, event" maxLength={40} className={adminField} /></div>
        <div><label htmlFor="action" className={adminLabel}>Action contains</label><input id="action" name="action" defaultValue={action} placeholder="update, publish, delete" maxLength={40} className={adminField} /></div>
        <button type="submit" className={adminButton}>Filter</button>
      </form>

      {rows.length === 0 ? <EmptyState>{entity || action ? "No entries match these filters." : "Nothing has been logged yet. Saves, publishes, status changes and permission changes appear here."}</EmptyState> : (
        <TableWrap label="Activity log">
          <table className="w-full min-w-[820px] text-[15px]">
            <thead><tr><th className={th}>When</th><th className={th}>Who</th><th className={th}>Action</th><th className={th}>About</th><th className={th}>Details</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={`${td} whitespace-nowrap`}>{dateTime(r.created_at)}</td>
                  <td className={td}>{r.actor?.full_name || r.actor?.email || <span className="text-muted">Unknown</span>}</td>
                  <td className={`${td} font-mono text-[13px]`}>{r.action}</td>
                  <td className={td}>{r.entity}{r.entity_id && <p className="break-all font-mono text-xs text-muted">{r.entity_id}</p>}</td>
                  <td className={td}>{r.summary || <span className="text-muted">None</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
          {page > 1 ? <Link href={link(page - 1)} className={adminButtonQuiet}>Previous</Link> : <span />}
          <p className="text-sm text-muted">Page {page} of {pages}</p>
          {page < pages ? <Link href={link(page + 1)} className={adminButtonQuiet}>Next</Link> : <span />}
        </nav>
      )}
      <div className="h-16" />
    </>
  );
}
