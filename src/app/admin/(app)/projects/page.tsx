import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, td, th, StatusToggle, EmptyState } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { PROJECT_SELECT, rowToProject } from "@/lib/data/map";
import { serverClient } from "@/lib/supabase/server";
import { setProjectStatus } from "./actions";

export const metadata = { title: "Student projects" };

export default async function ProjectsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.studentProjects);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("student_projects").select(PROJECT_SELECT).order("created_at", { ascending: false });
  const rows = (data ?? []).map(rowToProject);
  return (
    <>
      <AdminTitle title="Student projects" lead="Only Published projects appear on the website." actions={<Link href="/admin/projects/new" className={adminButton}>New project</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 ? <EmptyState>No projects yet.</EmptyState> : (
        <TableWrap label="Student projects">
          <table className="w-full min-w-[720px] text-[15px]">
            <thead><tr><th className={th}>Project</th><th className={th}>Program</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className={td}><p className="font-semibold">{p.title}{p.isFeatured && <span className="ml-2 font-mono text-xs text-brand-text">Featured</span>}</p>{p.team && <p className="text-sm text-muted">{p.team}</p>}</td>
                  <td className={td}>{p.program?.title ?? <span className="text-muted">None</span>}</td>
                  <td className={td}><Pill tone={p.status === "published" ? "good" : "plain"}>{p.status[0].toUpperCase() + p.status.slice(1)}</Pill></td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/projects/${p.id}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {p.title}</span></Link>
                      <StatusToggle action={setProjectStatus} id={p.id} published={p.status === "published"} label={p.title} />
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
