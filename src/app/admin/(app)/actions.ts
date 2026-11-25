"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { refreshPublic, str } from "@/lib/admin/action-kit";
import { ACCESS, can, requireRole, ROLES } from "@/lib/admin/auth";
import { parseProgramForm, readRows, type ProgramErrors } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { LEAD_STATUS_VALUES } from "@/lib/admin/leads-query";
import { missingMedia } from "@/lib/admin/media-query";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type FormState = { error?: string; errors?: ProgramErrors } | undefined;


// ---------- programs ----------

export async function saveProgram(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole(ACCESS.programsWrite);
  const supabase = await serverClient();

  const rawId = str(fd, "id");
  if (rawId && !isUuid(rawId)) return { error: "That program could not be found." };
  const programId = rawId || randomUUID();
  const { value: v, errors } = parseProgramForm(fd);
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };

  // Images come from the media library only.
  const bad = await missingMedia([v.image, v.banner, v.socialImage]);
  if (bad) return { error: bad, errors: { image: bad } };

  const row = {
    slug: v.slug, title: v.title, summary: v.summary, overview: v.overview, category_id: v.categoryId, duration: v.duration,
    mode: v.mode, level: v.level, target_audience: v.targetAudience, prerequisites: v.prerequisites, eligibility: v.eligibility,
    outcomes: v.outcomes, tools: v.tools, projects: v.projects, methodology: v.methodology,
    fee_amount: v.feeAmount, discounted_fee_amount: v.discountedFeeAmount, installment_text: v.installmentText,
    payment_instructions: v.paymentInstructions, fee_inclusions: v.feeInclusions, registration_deadline: v.registrationDeadline, is_featured: v.isFeatured,
    image_path: v.image, banner_path: v.banner, social_image_path: v.socialImage,
    status: v.status, seo_title: v.seoTitle, seo_description: v.seoDescription,
  };
  // The program row and everything under it (modules, FAQs, certification links) are saved by ONE database call, so a failure changes nothing.
  const saved = await supabase.rpc("save_program", {
    p_id: programId,
    p: {
      is_new: !rawId,
      row,
      modules: v.modules,
      faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })),
      certifications: v.certifications.map((c) => ({ certification_id: c.certificationId, relationship: c.relationship })),
    },
  });
  if (saved.error) {
    if (saved.error.code === "23505") return { error: "Fix the highlighted fields and save again.", errors: { slug: "Another program already uses that web address." } };
    if (saved.error.code === "42501") return { error: rawId ? "That program was not found (it may have been deleted in another tab), or you do not have permission to change it." : "You do not have permission to create programs." };
    return { error: `The program could not be saved: ${saved.error.message}` };
  }

  await logActivity(admin, rawId ? "program.update" : "program.create", "program", programId, `${v.title} (${v.status})`);
  refreshPublic();
  redirect(`/admin/programs/${programId}?saved=1`);
}

export async function deleteProgram(fd: FormData) {
  const admin = await requireRole(ACCESS.programsWrite);
  const id = str(fd, "id");
  if (!isUuid(id)) redirect("/admin/programs");
  const supabase = await serverClient();
  const { data } = await supabase.from("programs").select("title").eq("id", id).maybeSingle();
  const { error } = await supabase.from("programs").delete().eq("id", id);
  if (error) redirect(`/admin/programs/${id}?error=${encodeURIComponent("The program could not be deleted.")}`);
  await logActivity(admin, "program.delete", "program", id, data?.title ?? "");
  refreshPublic();
  redirect("/admin/programs?deleted=1");
}

export async function setProgramStatus(fd: FormData) {
  const admin = await requireRole(ACCESS.programsPublish);
  const id = str(fd, "id"), status = str(fd, "status", 20);
  if (!isUuid(id) || !(PROGRAM_STATUSES as readonly string[]).includes(status)) redirect("/admin/programs");
  const supabase = await serverClient();
  const { data, error } = await supabase.from("programs").update({ status }).eq("id", id).select("id");
  if (error || !data?.length) redirect(`/admin/programs?error=${encodeURIComponent("The program could not be updated.")}`);
  await logActivity(admin, `program.${status}`, "program", id);
  refreshPublic();
  redirect("/admin/programs?saved=1");
}

// ---------- site-wide FAQs ----------

export async function saveGlobalFaqs(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole(ACCESS.faqs);
  const faqs = readRows(fd, "faqs")
    .map((r) => ({ question: (r.question ?? "").trim().slice(0, 300), answer: (r.answer ?? "").trim().slice(0, 3000), is_published: r.isPublished === "on" }))
    .filter((f) => f.question || f.answer);
  if (faqs.some((f) => !f.question || !f.answer)) return { error: "Every FAQ needs both a question and an answer.", errors: { faqs: "Every FAQ needs both a question and an answer." } };
  const { error } = await (await serverClient()).rpc("replace_global_faqs", { p_faqs: faqs });
  if (error) return { error: `The FAQs could not be saved: ${error.message}` };
  await logActivity(admin, "faq.update", "faq", "", `${faqs.length} site-wide FAQs`);
  refreshPublic();
  redirect("/admin/faqs?saved=1");
}

// ---------- leads ----------

export async function updateLead(fd: FormData) {
  const admin = await requireRole(ACCESS.leads);
  const id = str(fd, "id"), status = str(fd, "status", 40), assignee = str(fd, "assignedTo", 40);
  if (!isUuid(id) || !(LEAD_STATUS_VALUES as readonly string[]).includes(status) || (assignee && !isUuid(assignee))) redirect("/admin/leads");
  // Only Super Admin and Admissions Manager may reassign; a Counsellor changes status only (the database also refuses a hand-off).
  const canAssign = can(admin, "leadsAssign");
  const { error } = await (await serverClient()).from("leads").update(canAssign ? { status, assigned_to: assignee || null } : { status }).eq("id", id);
  if (!error) await logActivity(admin, canAssign ? "lead.update" : "lead.status", "lead", id, canAssign && assignee ? `${status}, assigned` : status);
  redirect(`/admin/leads/${id}?${error ? `error=${encodeURIComponent("The lead could not be updated.")}` : "saved=1"}`);
}

export async function addNote(fd: FormData) {
  const admin = await requireRole(ACCESS.leads);
  const id = str(fd, "id"), body = str(fd, "body", 4000);
  if (!isUuid(id)) redirect("/admin/leads");
  if (!body) redirect(`/admin/leads/${id}?error=${encodeURIComponent("Write a note before adding it.")}`);
  const { error } = await (await serverClient()).from("lead_notes").insert({ lead_id: id, author_id: admin.userId, body });
  redirect(`/admin/leads/${id}?${error ? `error=${encodeURIComponent("The note could not be added.")}` : "saved=1"}#notes`);
}

// ---------- users ----------

export async function updateMember(fd: FormData) {
  const admin = await requireRole(ACCESS.users);
  const id = str(fd, "id"), role = str(fd, "role", 30), active = fd.get("isActive") === "on";
  if (!isUuid(id) || !(ROLES as readonly string[]).includes(role)) redirect("/admin/users");
  // A Super Admin cannot lock themselves out.
  if (id === admin.userId && (role !== "super_admin" || !active)) redirect(`/admin/users?error=${encodeURIComponent("You cannot remove your own Super Admin access.")}`);
  const { data: changed, error } = await (await serverClient()).from("profiles").update({ role, is_active: active }).eq("id", id).select("id");
  if (!error && changed?.length) await logActivity(admin, "user.permission", "user", id, `${role}, ${active ? "active" : "inactive"}`);
  redirect(`/admin/users?${error || !changed?.length ? `error=${encodeURIComponent("The change could not be saved.")}` : "saved=1"}`);
}
