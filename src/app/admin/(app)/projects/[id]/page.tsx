import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { linkChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { PROJECT_SELECT, rowToProject } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteProject } from "../actions";

export const metadata = { title: "Edit project" };

export default async function EditProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.studentProjects);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data } = await (await serverClient()).from("student_projects").select(PROJECT_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const project = rowToProject(data);
  const [{ programs }, media] = await Promise.all([linkChoices(), listMediaForPicker()]);
  return (
    <>
      <AdminTitle title={project.title} actions={<Link href="/admin/projects" className={adminButtonQuiet}>Back to projects</Link>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published projects.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <ProjectForm key={`${project.id}-${saved ?? ""}`} project={project} programs={programs} media={media} />
      <DangerZone title="Delete this project" button="Delete project" action={deleteProject} id={project.id}>This removes the project for good. To hide it without deleting, set the status to Archived instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
