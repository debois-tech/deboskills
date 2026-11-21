"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { ACCESS, can, requireRole, ROLES } from "@/lib/admin/auth";
import { parseProgramForm, readRows, type ProgramErrors } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { LEAD_STATUS_VALUES } from "@/lib/admin/leads-query";
import { MEDIA_PATH } from "@/lib/admin/media";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type FormState = { error?: string; errors?: ProgramErrors } | undefined;

const str = (fd: FormData, k: string, max = 200) => { const v = fd.get(k); return typeof v === "string" ? v.trim().slice(0, max) : ""; };
/** Public pages are cached; after any content change, refresh them all straight away. */
const refreshPublic = () => revalidatePath("/", "layout");

// ---------- programs ----------

export async function saveProgram(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole(ACCESS.programsWrite);
  const supabase = await serverClient();

  const rawId = str(fd, "id");
  if (rawId && !isUuid(rawId)) return { error: "That program could not be found." };
  const programId = rawId || randomUUID();
  const { value: v, errors } = parseProgramForm(fd);
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };

  // Image: chosen from the media library (empty = none). Only a path that exists in the library is accepted.
  const picked = str(fd, "image", 80);
  let imagePath = "";
  if (picked) {
    const { data: asset } = MEDIA_PATH.test(picked) ? await supabase.from("media_assets").select("path").eq("path", picked).maybeSingle() : { data: null };
    if (!asset) return { error: "That image is no longer in the media library. Choose another.", errors: { image: "Choose an image from the library." } };
    imagePath = picked;
  }

  const row = {
    slug: v.slug, title: v.title, summary: v.summary, overview: v.overview, category: v.category, duration: v.duration,
    mode: v.mode, level: v.level, target_audience: v.targetAudience, prerequisites: v.prerequisites, eligibility: v.eligibility,
    outcomes: v.outcomes, tools: v.tools, fee_text: v.feeText, fee_inclusions: v.feeInclusions, image_path: imagePath,
    status: v.status, seo_title: v.seoTitle, seo_description: v.seoDescription,
  };
  const write = rawId
    ? await supabase.from("programs").update(row).eq("id", programId).select("id")
    : await supabase.from("programs").insert({ id: programId, ...row }).select("id");
  if (write.error) {
    if (write.error.code === "23505") return { error: "Fix the highlighted fields and save again.", errors: { slug: "Another program already uses that web address." } };
    return { error: `The program could not be saved: ${write.error.message}` };
  }
  if (!write.data?.length) return { error: "That program was not found, or you do not have permission to change it." };

  const kids = await supabase.rpc("replace_program_children", {
    p_program: programId,
    p_modules: v.modules,
    p_batches: v.batches.map((b) => ({ start_date: b.startDate, mode: b.mode ?? "", fee_text: b.feeText, status: b.status })),
    p_faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })),
  });
  if (kids.error) {
    refreshPublic();
    return { error: `The program details were saved, but its modules, batches and FAQs were not changed (${kids.error.message}). Nothing was lost; try saving again.` };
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
  const { error } = await supabase.from("programs").update({ status }).eq("id", id);
  if (!error) await logActivity(admin, `program.${status}`, "program", id);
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
