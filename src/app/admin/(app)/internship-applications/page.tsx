import Link from "next/link";
import { APPLICATION_STATUS_LABEL, AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { APPLICATION_STATUS_VALUES, pageParam, parseApplicationFilters } from "@/lib/admin/applications-query";
import { searchClause } from "@/lib/admin/leads-query";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Internship applications" };
const PAGE = 25;
type Row = { id: string; name: string; phone: string; email: string; college: string; status: string; created_at: string; resume_path: string; internship_title: string; internships: { title: string } | null; assignee: { full_name: string } | null };

// The shared filter parser's `program` field carries the internship id here.
export default async function InternshipApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(ACCESS.internshipApplications);
  const sp = await searchParams;
  const f = parseApplicationFilters(sp);
  const page = pageParam(sp.page);
  const supabase = await serverClient();
  const raw = new URLSearchParams(Object.fromEntries(Object.entries(sp).filter(([, v]) => typeof v === "string")) as Record<string, string>);
  const internshipId = parseApplicationFilters({ program: raw.get("internship") ?? "" }).program;

  let q = supabase.from("internship_applications")
    .select("id, name, phone, email, college, status, created_at, resume_path, internship_title, internships(title), assignee:profiles!assigned_to(full_name)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (f.q) q = q.or(searchClause(f.q));
  if (f.status) q = q.eq("status", f.status);
  if (internshipId) q = q.eq("internship_id", internshipId);
  const [{ data, count, error }, internships] = await Promise.all([q, supabase.from("internships").select("id, title").order("title")]);
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const qs = (p: number) => new URLSearchParams({ ...(f.q ? { q: f.q } : {}), ...(f.status ? { status: f.status } : {}), ...(internshipId ? { internship: internshipId } : {}), ...(p > 1 ? { page: String(p) } : {}) });
  const filtered = Boolean(f.q || f.status || internshipId);

  return (
    <>
      <AdminTitle title="Internship applications" lead={`${(count ?? 0).toLocaleString("en-IN")} ${count === 1 ? "application" : "applications"} match.`}
        actions={<a href={`/admin/internship-applications/export?${qs(1)}`} className={adminButtonQuiet}>Export to CSV</a>} />
      {error && <Notice kind="error">The applications could not be loaded.</Notice>}
      <form method="get" className="mb-8 grid gap-4 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
        <div><label htmlFor="q" className={adminLabel}>Search name, email or phone</label><input id="q" name="q" defaultValue={f.q} className={adminField} /></div>
        <div><label htmlFor="status" className={adminLabel}>Status</label>
          <select id="status" name="status" defaultValue={f.status} className={adminField}><option value="">All statuses</option>{APPLICATION_STATUS_VALUES.map((s) => <option key={s} value={s}>{APPLICATION_STATUS_LABEL[s]}</option>)}</select></div>
        <div><label htmlFor="internship" className={adminLabel}>Internship</label>
          <select id="internship" name="internship" defaultValue={internshipId} className={adminField}><option value="">All internships</option>{(internships.data ?? []).map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}</select></div>
        <button type="submit" className={adminButton}>Filter</button>
      </form>
      {rows.length === 0 ? <p className="max-w-xl text-lg text-muted">{filtered ? "No applications match these filters." : "No internship applications yet."}</p> : (
        <TableWrap label="Internship applications">
          <table className="w-full min-w-[860px] text-[15px]">
            <thead><tr><th className={th}>Applicant</th><th className={th}>Contact</th><th className={th}>Internship</th><th className={th}>Status</th><th className={th}>Resume</th><th className={th}>Applied</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className={td}><Link href={`/admin/internship-applications/${a.id}`} className="font-semibold underline-offset-4 hover:underline">{a.name}</Link><p className="text-sm text-muted">{a.college}</p></td>
                  <td className={td}><p>{a.phone}</p><p className="text-sm text-muted">{a.email}</p></td>
                  <td className={td}>{a.internships?.title || a.internship_title}</td>
                  <td className={td}><Pill tone={a.status === "new" ? "warn" : "plain"}>{APPLICATION_STATUS_LABEL[a.status] ?? a.status}</Pill></td>
                  <td className={td}>{a.resume_path ? "On file" : <span className="text-muted">None</span>}</td>
                  <td className={td}>{dateTime(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
          {page > 1 ? <Link href={`/admin/internship-applications?${qs(page - 1)}`} className={adminButtonQuiet}>Previous</Link> : <span />}
          <p className="text-sm text-muted">Page {page} of {pages}</p>
          {page < pages ? <Link href={`/admin/internship-applications?${qs(page + 1)}`} className={adminButtonQuiet}>Next</Link> : <span />}
        </nav>
      )}
      <div className="h-16" />
    </>
  );
}
