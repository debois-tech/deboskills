import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, can, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { setProgramStatus } from "../actions";

export const metadata = { title: "Programs" };
type Row = { id: string; slug: string; title: string; status: string; updated_at: string; program_categories: { name: string } | null };

export default async function ProgramsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const admin = await requireRole(ACCESS.programsView);
  const { saved, deleted, error } = await searchParams;
  const canWrite = can(admin, "programsWrite");
  const canPublish = can(admin, "programsPublish");
  const { data } = await (await serverClient()).from("programs").select("id, slug, title, status, updated_at, program_categories(name)").order("updated_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <AdminTitle title="Programs" lead="Only Published programs appear on the website." actions={canWrite ? <Link href="/admin/programs/new" className={adminButton}>New program</Link> : undefined} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {deleted && <Notice kind="ok">Program deleted.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 ? (
        <p className="max-w-xl border-t-2 border-ink pt-6 text-lg text-muted">No programs yet.{canWrite ? " Create the first one to put it on the website." : ""}</p>
      ) : (
        <TableWrap label="Programs">
          <table className="w-full min-w-[720px] text-[15px]">
            <thead><tr><th className={th}>Program</th><th className={th}>Category</th><th className={th}>Status</th><th className={th}>Last changed</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className={td}><p className="font-semibold">{p.title}</p><p className="font-mono text-xs text-muted">/programs/{p.slug}</p></td>
                  <td className={td}>{p.program_categories?.name || <span className="text-muted">None</span>}</td>
                  <td className={td}><Pill tone={p.status === "published" ? "good" : "plain"}>{p.status[0].toUpperCase() + p.status.slice(1)}</Pill></td>
                  <td className={td}>{dateTime(p.updated_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      {canWrite && <Link href={`/admin/programs/${p.id}`} className={adminButtonQuiet}>Edit</Link>}
                      {canPublish && (
                        <form action={setProgramStatus}>
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="status" value={p.status === "published" ? "draft" : "published"} />
                          <button type="submit" className={adminButtonQuiet}>{p.status === "published" ? "Unpublish" : "Publish"}</button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
