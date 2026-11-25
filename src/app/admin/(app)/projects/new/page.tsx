import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { linkChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";

export const metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireRole(ACCESS.studentProjects);
  const [{ programs }, media] = await Promise.all([linkChoices(), listMediaForPicker()]);
  return (
    <>
      <AdminTitle title="New project" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/projects" className="text-sm font-semibold underline underline-offset-4">Back to projects</Link>} />
      <ProjectForm programs={programs} media={media} />
    </>
  );
}
