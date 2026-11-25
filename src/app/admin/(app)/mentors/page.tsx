import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, td, th, StatusToggle, EmptyState } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { MENTOR_SELECT, rowToMentor } from "@/lib/data/map";
import { serverClient } from "@/lib/supabase/server";
import { setMentorStatus } from "./actions";

export const metadata = { title: "Mentors" };

export default async function MentorsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.mentors);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("mentors").select(MENTOR_SELECT).order("name");
  const rows = (data ?? []).map(rowToMentor);
  return (
    <>
      <AdminTitle title="Mentors" lead="Only Published mentors appear on the website. A mentor shows on a program's page when both are published." actions={<Link href="/admin/mentors/new" className={adminButton}>New mentor</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 ? <EmptyState>No mentors yet.</EmptyState> : (
        <TableWrap label="Mentors">
          <table className="w-full min-w-[720px] text-[15px]">
            <thead><tr><th className={th}>Mentor</th><th className={th}>Programs</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((m) => (
                <tr key={m.id}>
                  <td className={td}><p className="font-semibold">{m.name}{m.isFeatured && <span className="ml-2 font-mono text-xs text-brand-text">Featured</span>}</p>{m.designation && <p className="text-sm text-muted">{m.designation}</p>}</td>
                  <td className={td}>{m.programIds.length}</td>
                  <td className={td}><Pill tone={m.status === "published" ? "good" : "plain"}>{m.status[0].toUpperCase() + m.status.slice(1)}</Pill></td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/mentors/${m.id}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {m.name}</span></Link>
                      <StatusToggle action={setMentorStatus} id={m.id} published={m.status === "published"} label={m.name} />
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
