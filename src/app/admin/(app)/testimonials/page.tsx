import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, td, th, StatusToggle, EmptyState } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { STORY_SELECT, rowToStory } from "@/lib/data/map";
import { serverClient } from "@/lib/supabase/server";
import { setStoryStatus } from "./actions";

export const metadata = { title: "Student stories" };

export default async function StoriesAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.stories);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("testimonials").select(STORY_SELECT).order("created_at", { ascending: false });
  const rows = (data ?? []).map(rowToStory);
  return (
    <>
      <AdminTitle title="Student stories" lead="Written and video testimonials. Only Published stories appear on the website." actions={<Link href="/admin/testimonials/new" className={adminButton}>New story</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 ? <EmptyState>No stories yet.</EmptyState> : (
        <TableWrap label="Student stories">
          <table className="w-full min-w-[760px] text-[15px]">
            <thead><tr><th className={th}>Student</th><th className={th}>Program</th><th className={th}>Content</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className={td}><p className="font-semibold">{s.studentName}{s.isFeatured && <span className="ml-2 font-mono text-xs text-brand-text">Featured</span>}</p></td>
                  <td className={td}>{s.program ? `${s.program.title}${s.batchCode ? `, ${s.batchCode}` : ""}` : <span className="text-muted">None</span>}</td>
                  <td className={td}>{[s.quote && "Quote", s.videoUrl && "Video"].filter(Boolean).join(" and ") || <span className="text-muted">Empty</span>}</td>
                  <td className={td}><Pill tone={s.status === "published" ? "good" : "plain"}>{s.status[0].toUpperCase() + s.status.slice(1)}</Pill></td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/testimonials/${s.id}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {s.studentName}</span></Link>
                      <StatusToggle action={setStoryStatus} id={s.id} published={s.status === "published"} label={s.studentName} />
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
