import Link from "next/link";
import { APPLICATION_STATUS_LABEL, AdminTitle, Pill, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, can, requireRole } from "@/lib/admin/auth";
import { APPLICATION_STATUS_VALUES, applicationFilterQuery, pageParam, parseApplicationFilters } from "@/lib/admin/applications-query";
import { searchClause } from "@/lib/admin/leads-query";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Applications" };
const PAGE = 25;
type Row = { id: string; name: string; phone: string; email: string; status: string; created_at: string; program_title: string; batch_code: string; programs: { title: string } | null; batches: { code: string } | null; assignee: { full_name: string } | null };

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireRole(ACCESS.applications);
  const sp = await searchParams;
  const f = parseApplicationFilters(sp);
  const page = pageParam(sp.page);
  const canExport = can(admin, "applicationsExport");
  const supabase = await serverClient();

  let q = supabase.from("applications")
    .select("id, name, phone, email, status, created_at, program_title, batch_code, programs(title), batches(code), assignee:profiles!assigned_to(full_name)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (f.q) q = q.or(searchClause(f.q));
  if (f.status) q = q.eq("status", f.status);
  if (f.program) q = q.eq("program_id", f.program);
  if (f.batch) q = q.eq("batch_id", f.batch);
  const [{ data, count }, programs, batches] = await Promise.all([
    q, supabase.from("programs").select("id, title").order("title"), supabase.from("batches").select("id, code, programs(title)").order("code"),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const link = (p: number) => `/admin/applications?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(applicationFilterQuery(f))), ...(p > 1 ? { page: String(p) } : {}) })}`;
  const filtered = Boolean(f.q || f.status || f.program || f.batch);

  return (
    <>
      <AdminTitle title="Applications" lead={`${(count ?? 0).toLocaleString("en-IN")} ${count === 1 ? "application" : "applications"} match.`}
        actions={canExport ? <a href={`/admin/applications/export?${applicationFilterQuery(f)}`} className={adminButtonQuiet}>Export to CSV</a> : undefined} />

      <form method="get" className="mb-8 grid gap-4 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] lg:items-end">
        <div><label htmlFor="q" className={adminLabel}>Search name, email or phone</label><input id="q" name="q" defaultValue={f.q} className={adminField} /></div>
        <div><label htmlFor="status" className={adminLabel}>Status</label>
          <select id="status" name="status" defaultValue={f.status} className={adminField}><option value="">All statuses</option>{APPLICATION_STATUS_VALUES.map((s) => <option key={s} value={s}>{APPLICATION_STATUS_LABEL[s]}</option>)}</select></div>
        <div><label htmlFor="program" className={adminLabel}>Program</label>
          <select id="program" name="program" defaultValue={f.program} className={adminField}><option value="">All programs</option>{(programs.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
        <div><label htmlFor="batch" className={adminLabel}>Batch</label>
          <select id="batch" name="batch" defaultValue={f.batch} className={adminField}><option value="">All batches</option>
            {((batches.data ?? []) as unknown as { id: string; code: string; programs: { title: string } | null }[]).map((b) => <option key={b.id} value={b.id}>{b.programs?.title ? `${b.programs.title}, ` : ""}{b.code || "Unnamed batch"}</option>)}</select></div>
        <button type="submit" className={adminButton}>Filter</button>
      </form>

      {rows.length === 0 ? <p className="max-w-xl text-lg text-muted">{filtered ? "No applications match these filters." : "No applications yet. They appear here when someone applies as a learner."}</p> : (
        <TableWrap label="Applications">
          <table className="w-full min-w-[900px] text-[15px]">
            <thead><tr><th className={th}>Applicant</th><th className={th}>Contact</th><th className={th}>Program and batch</th><th className={th}>Status</th><th className={th}>Counsellor</th><th className={th}>Applied</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className={td}><Link href={`/admin/applications/${a.id}`} className="font-semibold underline-offset-4 hover:underline">{a.name}</Link></td>
                  <td className={td}><p>{a.phone}</p><p className="text-sm text-muted">{a.email}</p></td>
                  <td className={td}>{a.programs?.title || a.program_title || <span className="text-muted">None chosen</span>}{(a.batches?.code || a.batch_code) && <p className="text-sm text-muted">{a.batches?.code || a.batch_code}</p>}</td>
                  <td className={td}><Pill tone={a.status === "new" ? "warn" : a.status === "enrolled" ? "good" : "plain"}>{APPLICATION_STATUS_LABEL[a.status] ?? a.status}</Pill></td>
                  <td className={td}>{a.assignee?.full_name || <span className="text-muted">Unassigned</span>}</td>
                  <td className={td}>{dateTime(a.created_at)}</td>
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
