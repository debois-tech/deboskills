"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { goto, refreshPublic, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { parseInternshipForm } from "@/lib/admin/catalog-forms";
import type { ProgramErrors } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type InternshipState = { error?: string; errors?: ProgramErrors } | undefined;

export async function saveInternship(_prev: InternshipState, fd: FormData): Promise<InternshipState> {
  const admin = await requireRole(ACCESS.internships);
  const rawId = str(fd, "id", 40);
  if (rawId && !isUuid(rawId)) return { error: "That internship could not be found." };
  const { value: v, errors } = parseInternshipForm(fd);
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };

  const row = {
    slug: v.slug, title: v.title, summary: v.summary, description: v.description, domain: v.domain, duration: v.duration, eligibility: v.eligibility, mode: v.mode,
    application_deadline: v.applicationDeadline, responsibilities: v.responsibilities, skills: v.skills, projects: v.projects, outcomes: v.outcomes,
    structure: v.structure, application_process: v.applicationProcess, phase: v.phase, status: v.status, is_featured: v.isFeatured, seo_title: v.seoTitle, seo_description: v.seoDescription,
  };
  const id = rawId || randomUUID();
  // The internship and its FAQs are saved by ONE database call, so a failure changes nothing.
  const saved = await (await serverClient()).rpc("save_internship", {
    p_id: id,
    p: { is_new: !rawId, row, faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })) },
  });
  if (saved.error) {
    if (saved.error.code === "23505") return { error: "Fix the highlighted fields and save again.", errors: { slug: "Another internship already uses that web address." } };
    if (saved.error.code === "42501") return { error: rawId ? "That internship was not found (it may have been deleted in another tab), or you do not have permission to change it." : "You do not have permission to create internships." };
    return { error: `The internship could not be saved: ${saved.error.message}` };
  }
  await logActivity(admin, rawId ? "internship.update" : "internship.create", "internship", id, `${v.title} (${v.status}, ${v.phase})`);
  refreshPublic();
  redirect(`/admin/internships/${id}?saved=1`);
}

export async function setInternshipStatus(fd: FormData) {
  const admin = await requireRole(ACCESS.internships);
  const id = str(fd, "id", 40), status = str(fd, "status", 20);
  if (!isUuid(id) || !(PROGRAM_STATUSES as readonly string[]).includes(status)) goto("/admin/internships", "error", "That change could not be made.");
  const { data, error } = await (await serverClient()).from("internships").update({ status }).eq("id", id).select("id");
  if (error || !data?.length) goto("/admin/internships", "error", "The internship could not be updated.");
  await logActivity(admin, `internship.${status}`, "internship", id);
  refreshPublic();
  goto("/admin/internships", "saved");
}

export async function deleteInternship(fd: FormData) {
  const admin = await requireRole(ACCESS.internships);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto("/admin/internships", "error", "That internship could not be found.");
  const supabase = await serverClient();
  const { data } = await supabase.from("internships").select("title").eq("id", id).maybeSingle();
  const { error } = await supabase.from("internships").delete().eq("id", id);
  if (error) goto(`/admin/internships/${id}`, "error", "The internship could not be deleted.");
  await logActivity(admin, "internship.delete", "internship", id, data?.title ?? "");
  refreshPublic();
  goto("/admin/internships", "saved");
}
