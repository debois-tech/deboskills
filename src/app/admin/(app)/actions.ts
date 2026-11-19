"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ACCESS, requireRole, ROLES } from "@/lib/admin/auth";
import { parseProgramForm, readRows, sniffImage, type ProgramErrors } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { LEAD_STATUS_VALUES } from "@/lib/admin/leads-query";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type FormState = { error?: string; errors?: ProgramErrors } | undefined;

const IMAGE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/i;
const MAX_IMAGE = 2 * 1024 * 1024;

const str = (fd: FormData, k: string, max = 200) => { const v = fd.get(k); return typeof v === "string" ? v.trim().slice(0, max) : ""; };
/** Public pages are cached; after any content change, refresh them all straight away. */
const refreshPublic = () => revalidatePath("/", "layout");

// ---------- programs ----------

export async function saveProgram(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole(ACCESS.programsWrite);
  const supabase = await serverClient();

  const rawId = str(fd, "id");
  if (rawId && !isUuid(rawId)) return { error: "That program could not be found." };
  const programId = rawId || randomUUID();
  const { value: v, errors } = parseProgramForm(fd);
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };

  // Image: keep the current one, replace it, or remove it. The type is read from the file's own bytes, never from its name.
  const current = str(fd, "currentImage");
  const oldPath = IMAGE_PATH.test(current) ? current : "";
  let imagePath = fd.get("removeImage") === "on" ? "" : oldPath;
  const file = fd.get("image");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE) return { error: "The image is over 2 MB. Choose a smaller one.", errors: { image: "Image must be under 2 MB." } };
    const kind = sniffImage(new Uint8Array(await file.arrayBuffer()));
    if (!kind) return { error: "The image must be a PNG, JPEG or WebP file.", errors: { image: "Use a PNG, JPEG or WebP image." } };
    const path = `${programId}/${randomUUID()}.${kind.ext}`;
    const up = await supabase.storage.from("program-images").upload(path, await file.arrayBuffer(), { contentType: kind.type });
    if (up.error) return { error: `The image could not be uploaded: ${up.error.message}` };
    imagePath = path;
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

  if (oldPath && oldPath !== imagePath) await supabase.storage.from("program-images").remove([oldPath]); // best effort
  refreshPublic();
  redirect(`/admin/programs/${programId}?saved=1`);
}

export async function deleteProgram(fd: FormData) {
  await requireRole(ACCESS.programsWrite);
  const id = str(fd, "id");
  if (!isUuid(id)) redirect("/admin/programs");
  const supabase = await serverClient();
  const { data } = await supabase.from("programs").select("image_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("programs").delete().eq("id", id);
  if (error) redirect(`/admin/programs/${id}?error=${encodeURIComponent("The program could not be deleted.")}`);
  if (data?.image_path && IMAGE_PATH.test(data.image_path)) await supabase.storage.from("program-images").remove([data.image_path]);
  refreshPublic();
  redirect("/admin/programs?deleted=1");
}

export async function setProgramStatus(fd: FormData) {
  await requireRole(ACCESS.programsPublish);
  const id = str(fd, "id"), status = str(fd, "status", 20);
  if (!isUuid(id) || !(PROGRAM_STATUSES as readonly string[]).includes(status)) redirect("/admin/programs");
  const supabase = await serverClient();
  await supabase.from("programs").update({ status }).eq("id", id);
  refreshPublic();
  redirect("/admin/programs?saved=1");
}

// ---------- site-wide FAQs ----------

export async function saveGlobalFaqs(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole(ACCESS.faqs);
  const faqs = readRows(fd, "faqs")
    .map((r) => ({ question: (r.question ?? "").trim().slice(0, 300), answer: (r.answer ?? "").trim().slice(0, 3000), is_published: r.isPublished === "on" }))
    .filter((f) => f.question || f.answer);
  if (faqs.some((f) => !f.question || !f.answer)) return { error: "Every FAQ needs both a question and an answer.", errors: { faqs: "Every FAQ needs both a question and an answer." } };
  const { error } = await (await serverClient()).rpc("replace_global_faqs", { p_faqs: faqs });
  if (error) return { error: `The FAQs could not be saved: ${error.message}` };
  refreshPublic();
  redirect("/admin/faqs?saved=1");
}

// ---------- leads ----------

export async function updateLead(fd: FormData) {
  await requireRole(ACCESS.leads);
  const id = str(fd, "id"), status = str(fd, "status", 40), assignee = str(fd, "assignedTo", 40);
  if (!isUuid(id) || !(LEAD_STATUS_VALUES as readonly string[]).includes(status) || (assignee && !isUuid(assignee))) redirect("/admin/leads");
  const { error } = await (await serverClient()).from("leads").update({ status, assigned_to: assignee || null }).eq("id", id);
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

// ---------- team ----------

export async function updateMember(fd: FormData) {
  const admin = await requireRole(ACCESS.team);
  const id = str(fd, "id"), role = str(fd, "role", 30), active = fd.get("isActive") === "on";
  if (!isUuid(id) || !(ROLES as readonly string[]).includes(role)) redirect("/admin/team");
  // A Super Admin cannot lock themselves out.
  if (id === admin.userId && (role !== "super_admin" || !active)) redirect(`/admin/team?error=${encodeURIComponent("You cannot remove your own Super Admin access.")}`);
  const { error } = await (await serverClient()).from("profiles").update({ role, is_active: active }).eq("id", id);
  redirect(`/admin/team?${error ? `error=${encodeURIComponent("The change could not be saved.")}` : "saved=1"}`);
}
