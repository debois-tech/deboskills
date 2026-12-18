"use server";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { refreshPublic, str } from "@/lib/admin/action-kit";
import { deleteEntity, saveEntity, setEntityState, type Entity, type EntityState } from "@/lib/admin/entity-actions";
import { ACCESS, can, requireRole, ROLES } from "@/lib/admin/auth";
import { parseProgramForm, readRows } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { LEAD_STATUS_VALUES } from "@/lib/admin/leads-query";
import { missingMedia } from "@/lib/admin/media-query";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type FormState = EntityState;


// ---------- programs ----------

const programCfg: Entity = { table: "programs", noun: "program", base: "/admin/programs", access: ACCESS.programsWrite, labelCol: "title", deleteNotice: "deleted" };

export async function saveProgram(_prev: FormState, fd: FormData): Promise<FormState> {
  return saveEntity(programCfg, fd, async (fd) => {
    const { value: v, errors } = parseProgramForm(fd);
    if (Object.keys(errors).length) return { errors };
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
      tag_ids: v.tagIds, is_paid: v.isPaid, talk_to_us: v.talkToUs, venue: v.venue, lesson_titles: v.content.lessons.map((l) => l.title),
    };
    // The program row and everything under it (modules, FAQs, certification links) are saved by ONE database call, so a failure changes nothing.
    return {
      rpc: "save_program",
      payload: {
        row,
        content: v.content,
        modules: v.modules,
        faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })),
        certifications: v.certifications.map((c) => ({ certification_id: c.certificationId, relationship: c.relationship })),
      },
      summary: `${v.title} (${v.status})`,
    };
  });
}

export async function deleteProgram(fd: FormData) {
  return deleteEntity(programCfg, fd);
}

export async function setProgramStatus(fd: FormData) {
  return setEntityState({ ...programCfg, access: ACCESS.programsPublish }, fd, { status: PROGRAM_STATUSES });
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
  const canAssign = can(admin, "leadsAssign");
  const { error } = await (await serverClient()).from("leads").update(canAssign ? { status, assigned_to: assignee || null } : { status }).eq("id", id);
  if (!error) await logActivity(admin, canAssign ? "lead.update" : "lead.status", "lead", id, canAssign && assignee ? `${status}, assigned` : status);
  redirect(`/admin/leads/${id}?${error ? `error=${encodeURIComponent("The enquiry could not be updated.")}` : "saved=1"}`);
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
  // An admin cannot lock themselves out.
  if (id === admin.userId && (role !== "admin" || !active)) redirect(`/admin/users?error=${encodeURIComponent("You cannot remove your own admin access.")}`);
  const { data: changed, error } = await (await serverClient()).from("profiles").update({ role, is_active: active }).eq("id", id).select("id");
  if (!error && changed?.length) await logActivity(admin, "user.permission", "user", id, `${role}, ${active ? "active" : "inactive"}`);
  redirect(`/admin/users?${error || !changed?.length ? `error=${encodeURIComponent("The change could not be saved.")}` : "saved=1"}`);
}
