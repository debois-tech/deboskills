import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole, ROLES } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { setProgramStatus } from "../actions";

export const metadata = { title: "Programs" };
type Row = { id: string; slug: string; title: string; category: string; status: string; updated_at: string };

export default async function ProgramsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  const admin = await requireRole(ROLES);
  const { saved, deleted } = await searchParams;
  const canWrite = (ACCESS.programsWrite as readonly string[]).includes(admin.role);
  const canPublish = (ACCESS.programsPublish as readonly string[]).includes(admin.role);
  const { data } = await (await serverClient()).from("programs").select("id, slug, title, category, status, updated_at").order("updated_at", { ascending: false });
  const rows = (data ?? []) as Row[];

  return (
    <>
      <AdminTitle title="Programs" lead="Only Published programs appear on the website." actions={canWrite ? <Link href="/admin/programs/new" className={adminButton}>New program</Link> : undefined} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {deleted && <Notice kind="ok">Program deleted.</Notice>}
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
                  <td className={td}>{p.category || <span className="text-muted">None</span>}</td>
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
