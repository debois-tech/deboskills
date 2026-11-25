import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { INTERNSHIP_PHASE_LABEL, type InternshipPhase } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";
import { setInternshipStatus } from "./actions";

export const metadata = { title: "Internships" };
type Row = { id: string; slug: string; title: string; status: string; phase: InternshipPhase; application_deadline: string | null; updated_at: string };

export default async function InternshipsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.internships);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("internships").select("id, slug, title, status, phase, application_deadline, updated_at").order("updated_at", { ascending: false });
  const rows = (data ?? []) as Row[];
  return (
    <>
      <AdminTitle title="Internships" lead="Only Published internships appear on the website; only ones in the Applications open phase take applications." actions={<Link href="/admin/internships/new" className={adminButton}>New internship</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 ? <p className="max-w-xl border-t-2 border-ink pt-6 text-lg text-muted">No internships yet.</p> : (
        <TableWrap label="Internships">
          <table className="w-full min-w-[820px] text-[15px]">
            <thead><tr><th className={th}>Internship</th><th className={th}>Status</th><th className={th}>Phase</th><th className={th}>Deadline</th><th className={th}>Last changed</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={td}><p className="font-semibold">{r.title}</p><p className="font-mono text-xs text-muted">/internships/{r.slug}</p></td>
                  <td className={td}><Pill tone={r.status === "published" ? "good" : "plain"}>{r.status[0].toUpperCase() + r.status.slice(1)}</Pill></td>
                  <td className={td}>{INTERNSHIP_PHASE_LABEL[r.phase]}</td>
                  <td className={td}>{r.application_deadline ? formatDate(r.application_deadline) : <span className="text-muted">None</span>}</td>
                  <td className={td}>{dateTime(r.updated_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/internships/${r.id}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {r.title}</span></Link>
                      <form action={setInternshipStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={r.status === "published" ? "draft" : "published"} />
                        <button type="submit" className={adminButtonQuiet}>{r.status === "published" ? "Unpublish" : "Publish"}<span className="sr-only"> {r.title}</span></button></form>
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
