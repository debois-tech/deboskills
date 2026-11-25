"use server";
import { ACCESS } from "@/lib/admin/auth";
import { parseInternshipForm } from "@/lib/admin/catalog-forms";
import { deleteEntity, saveEntity, setEntityState, type Entity, type EntityState } from "@/lib/admin/entity-actions";
import { PROGRAM_STATUSES } from "@/lib/data/types";

export type InternshipState = EntityState;

const cfg: Entity = { table: "internships", noun: "internship", base: "/admin/internships", access: ACCESS.internships, labelCol: "title" };

export async function saveInternship(_prev: InternshipState, fd: FormData): Promise<InternshipState> {
  return saveEntity(cfg, fd, async (fd) => {
    const { value: v, errors } = parseInternshipForm(fd);
    if (Object.keys(errors).length) return { errors };
    const row = {
      slug: v.slug, title: v.title, summary: v.summary, description: v.description, domain: v.domain, duration: v.duration, eligibility: v.eligibility, mode: v.mode,
      application_deadline: v.applicationDeadline, responsibilities: v.responsibilities, skills: v.skills, projects: v.projects, outcomes: v.outcomes,
      structure: v.structure, application_process: v.applicationProcess, phase: v.phase, status: v.status, is_featured: v.isFeatured, seo_title: v.seoTitle, seo_description: v.seoDescription,
    };
    // The internship and its FAQs are saved by ONE database call, so a failure changes nothing.
    return {
      rpc: "save_internship",
      payload: { row, faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })) },
      summary: `${v.title} (${v.status}, ${v.phase})`,
    };
  });
}

export async function setInternshipStatus(fd: FormData) {
  return setEntityState(cfg, fd, { status: PROGRAM_STATUSES });
}

export async function deleteInternship(fd: FormData) {
  return deleteEntity(cfg, fd);
}
