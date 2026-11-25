"use server";
import { ACCESS } from "@/lib/admin/auth";
import { parseProjectForm } from "@/lib/admin/catalog-forms";
import { deleteEntity, saveEntity, setEntityState, type Entity, type EntityState } from "@/lib/admin/entity-actions";
import { missingMedia } from "@/lib/admin/media-query";
import { PROGRAM_STATUSES } from "@/lib/data/types";

export type ProjectState = EntityState;

const cfg: Entity = { table: "student_projects", noun: "project", base: "/admin/projects", access: ACCESS.studentProjects, labelCol: "title" };

export async function saveProject(_prev: ProjectState, fd: FormData): Promise<ProjectState> {
  return saveEntity(cfg, fd, async (fd) => {
    const { value: v, errors } = parseProjectForm(fd);
    if (Object.keys(errors).length) return { errors };
    const bad = await missingMedia([v.image]);
    if (bad) return { error: bad, errors: { image: bad } };
    const row = {
      title: v.title, team: v.team, description: v.description, technologies: v.technologies, image_path: v.image,
      repo_url: v.repoUrl, live_url: v.liveUrl, program_id: v.programId, is_featured: v.isFeatured, status: v.status,
    };
    return { rpc: "save_student_project", payload: { row }, summary: `${v.title} (${v.status})` };
  });
}

export async function setProjectStatus(fd: FormData) {
  return setEntityState(cfg, fd, { status: PROGRAM_STATUSES });
}

export async function deleteProject(fd: FormData) {
  return deleteEntity(cfg, fd);
}
