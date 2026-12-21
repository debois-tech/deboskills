import Link from "next/link";
import { AdminTitle, LEAD_STATUS_LABEL, Pill, TableWrap, adminButton, adminField, adminLabel, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { LEAD_STATUS_VALUES } from "@/lib/admin/leads-query";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Certification enquiries" };
const PAGE = 25;
type Row = { id: string; created_at: string; certification_name: string; program_title: string; leads: { id: string; name: string; status: string; assignee: { full_name: string } | null } | null };

/** Enquiries that asked about a certification, newest first. The status and owner live on the lead (open it to change them). */
export default async function CertificationEnquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireRole(ACCESS.certEnquiries);
  const sp = await searchParams;
  const status = (LEAD_STATUS_VALUES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "";
  const certification = (sp.certification ?? "").slice(0, 120);
  const page = /^\d{1,6}$/.test(sp.page ?? "") ? Math.max(1, Number(sp.page)) : 1;
  const supabase = await serverClient();

  let q = supabase.from("lead_submissions")
    .select("id, created_at, certification_name, program_title, leads!inner(id, name, status, assignee:profiles!assigned_to(full_name))", { count: "exact" })
    .neq("certification_name", "").order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (status) q = q.eq("leads.status", status);
  if (certification) q = q.eq("certification_name", certification);
  const [{ data, count }, names] = await Promise.all([q, supabase.from("lead_submissions").select("certification_name").neq("certification_name", "").limit(1000)]);
  const rows = (data ?? []) as unknown as Row[];
  const options = [...new Set((names.data ?? []).map((n) => n.certification_name as string))].sort();
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const link = (p: number) => `/admin/certification-enquiries?${new URLSearchParams({ ...(status ? { status } : {}), ...(certification ? { certification } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <AdminTitle title="Certification enquiries" lead={`${(count ?? 0).toLocaleString("en-IN")} ${count === 1 ? "enquiry" : "enquiries"} about a certification. Open the person to change status, owner or notes.`} />
      <form method="get" className="mb-8 grid gap-4 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <div><label htmlFor="certification" className={adminLabel}>Certification</label>
          <select id="certification" name="certification" defaultValue={certification} className={adminField}><option value="">All certifications</option>{options.map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
        <div><label htmlFor="status" className={adminLabel}>Lead status</label>
          <select id="status" name="status" defaultValue={status} className={adminField}><option value="">All statuses</option>{Object.entries(LEAD_STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <button type="submit" className={adminButton}>Filter</button>
      </form>

      {rows.length === 0 ? <p className="max-w-xl text-lg text-muted">No enquiries about a certification match.</p> : (
        <TableWrap label="Certification enquiries">
          <table className="w-full min-w-[760px] text-[15px]">
            <thead><tr><th className={th}>When</th><th className={th}>Person</th><th className={th}>Certification</th><th className={th}>Lead status</th><th className={th}>Owner</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={td}>{dateTime(r.created_at)}</td>
                  <td className={td}>{r.leads ? <Link href={`/admin/leads/${r.leads.id}`} className="font-semibold underline underline-offset-4">{r.leads.name}</Link> : "Unknown"}</td>
                  <td className={td}>{r.certification_name}{r.program_title && <span className="text-muted">, also asked about {r.program_title}</span>}</td>
                  <td className={td}>{r.leads && <Pill tone={r.leads.status === "enrolled" ? "good" : "plain"}>{LEAD_STATUS_LABEL[r.leads.status] ?? r.leads.status}</Pill>}</td>
                  <td className={td}>{r.leads?.assignee?.full_name || <span className="text-muted">Unassigned</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-4">
          {page > 1 && <Link href={link(page - 1)} className="font-semibold underline underline-offset-4">Previous</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link href={link(page + 1)} className="font-semibold underline underline-offset-4">Next</Link>}
        </nav>
      )}
      <div className="h-16" />
    </>
  );
}
