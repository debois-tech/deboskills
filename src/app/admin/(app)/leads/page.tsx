import Link from "next/link";
import { AdminTitle, ENQUIRY_LABEL, LEAD_STATUS_LABEL, Pill, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, can, requireRole } from "@/lib/admin/auth";
import { filterQuery, parseLeadFilters, searchClause } from "@/lib/admin/leads-query";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Enquiries" };
const PAGE = 25;
type Row = { id: string; name: string; phone: string; email: string; enquiry_type: string; status: string; created_at: string; last_submitted_at: string; programs: { title: string } | null; assignee: { full_name: string } | null };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireRole(ACCESS.leads);
  const canExport = can(admin, "leadsExport");
  const sp = await searchParams;
  const f = parseLeadFilters(sp);
  const rawPage = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = /^\d{1,6}$/.test(rawPage ?? "") ? Math.max(1, Number(rawPage)) : 1;
  const supabase = await serverClient();

  let q = supabase.from("leads")
    .select("id, name, phone, email, enquiry_type, status, created_at, last_submitted_at, programs(title), assignee:profiles!assigned_to(full_name)", { count: "exact" })
    .order("last_submitted_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (f.q) q = q.or(searchClause(f.q));
  if (f.status) q = q.eq("status", f.status);
  if (f.program) q = q.eq("program_id", f.program);
  const [{ data, count }, programs] = await Promise.all([q, supabase.from("programs").select("id, title").order("title")]);
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const link = (p: number) => `/admin/leads?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(filterQuery(f))), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <AdminTitle title="Enquiries" lead={`${(count ?? 0).toLocaleString("en-IN")} ${count === 1 ? "enquiry matches" : "enquiries match"}.`}
        actions={canExport ? <a href={`/admin/leads/export?${filterQuery(f)}`} className={adminButtonQuiet}>Export to CSV</a> : undefined} />

      <form method="get" className="mb-8 grid gap-4 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
        <div><label htmlFor="q" className={adminLabel}>Search name, email or phone</label><input id="q" name="q" defaultValue={f.q} className={adminField} /></div>
        <div><label htmlFor="status" className={adminLabel}>Status</label>
          <select id="status" name="status" defaultValue={f.status} className={adminField}><option value="">All statuses</option>{Object.entries(LEAD_STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label htmlFor="program" className={adminLabel}>Program</label>
          <select id="program" name="program" defaultValue={f.program} className={adminField}><option value="">All programs</option>{(programs.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
        <button type="submit" className={adminButton}>Filter</button>
      </form>

      {rows.length === 0 ? <p className="max-w-xl text-lg text-muted">{count === 0 && !f.q && !f.status && !f.program ? "No enquiries yet. They appear here as soon as someone submits a form." : "No enquiries match these filters."}</p> : (
        <TableWrap label="Enquiries">
          <table className="w-full min-w-[860px] text-[15px]">
            <thead><tr><th className={th}>Person</th><th className={th}>Contact</th><th className={th}>Program</th><th className={th}>Status</th><th className={th}>Assigned</th><th className={th}>Last enquiry</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((l) => (
                <tr key={l.id}>
                  <td className={td}><Link href={`/admin/leads/${l.id}`} className="font-semibold underline-offset-4 hover:underline">{l.name}</Link><p className="text-sm text-muted">{ENQUIRY_LABEL[l.enquiry_type] ?? l.enquiry_type}</p></td>
                  <td className={td}><p>{l.phone}</p><p className="text-sm text-muted">{l.email}</p></td>
                  <td className={td}>{l.programs?.title ?? <span className="text-muted">None chosen</span>}</td>
                  <td className={td}><Pill tone={l.status === "new" ? "warn" : "plain"}>{LEAD_STATUS_LABEL[l.status] ?? l.status}</Pill></td>
                  <td className={td}>{l.assignee?.full_name || <span className="text-muted">Unassigned</span>}</td>
                  <td className={td}>{dateTime(l.last_submitted_at)}</td>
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
