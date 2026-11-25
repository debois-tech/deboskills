"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { goto, refreshPublic, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { parseBatchForm, parseCertificationForm, parseProviderForm } from "@/lib/admin/catalog-forms";
import { missingMedia } from "@/lib/admin/media-query";
import type { ProgramErrors } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type CatalogState = { error?: string; errors?: ProgramErrors } | undefined;


// ---------- batches ----------

export async function saveBatch(_prev: CatalogState, fd: FormData): Promise<CatalogState> {
  const admin = await requireRole(ACCESS.batches);
  const rawId = str(fd, "id", 40);
  if (rawId && !isUuid(rawId)) return { error: "That batch could not be found." };
  const { value: v, errors } = parseBatchForm(fd);
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };

  const row = {
    program_id: v.programId, code: v.code, start_date: v.startDate, end_date: v.endDate, schedule: v.schedule, timezone: v.timezone, mode: v.mode,
    seats_available: v.seatsAvailable, registration_deadline: v.registrationDeadline, registration_open: v.registrationOpen, fee_override: v.feeOverride,
    is_published: v.isPublished, status: v.status,
  };
  const supabase = await serverClient();
  const id = rawId || randomUUID();
  const write = rawId
    ? await supabase.from("batches").update(row).eq("id", id).select("id")
    : await supabase.from("batches").insert({ id, ...row }).select("id");
  if (write.error) return { error: write.error.code === "23503" ? "That program no longer exists." : `The batch could not be saved: ${write.error.message}` };
  if (!write.data?.length) return { error: "That batch was not found, or you do not have permission to change it." };

  await logActivity(admin, rawId ? "batch.update" : "batch.create", "batch", id, `${v.code || "batch"}, ${v.status}${v.registrationOpen ? ", registration open" : ""}`);
  refreshPublic();
  redirect(`/admin/batches/${id}?saved=1`);
}

/** The quick Open/Close registration button in the batch list. Independent of the batch status (FR-04). */
export async function setBatchRegistration(fd: FormData) {
  const admin = await requireRole(ACCESS.batches);
  const id = str(fd, "id", 40), open = str(fd, "open", 5) === "1";
  if (!isUuid(id)) goto("/admin/batches", "error", "That batch could not be found.");
  const { data, error } = await (await serverClient()).from("batches").update({ registration_open: open }).eq("id", id).select("id");
  if (error || !data?.length) goto("/admin/batches", "error", "The batch could not be updated.");
  await logActivity(admin, open ? "batch.registration_opened" : "batch.registration_closed", "batch", id);
  refreshPublic();
  goto("/admin/batches", "saved");
}

export async function deleteBatch(fd: FormData) {
  const admin = await requireRole(ACCESS.batches);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto("/admin/batches", "error", "That batch could not be found.");
  const { error } = await (await serverClient()).from("batches").delete().eq("id", id);
  if (error) goto(`/admin/batches/${id}`, "error", "The batch could not be deleted.");
  await logActivity(admin, "batch.delete", "batch", id);
  refreshPublic();
  goto("/admin/batches", "saved");
}

// ---------- certification providers ----------

export async function saveProvider(fd: FormData) {
  const admin = await requireRole(ACCESS.providers);
  const id = str(fd, "id", 40);
  const { value: v, errors } = parseProviderForm(fd);
  const first = Object.values(errors)[0];
  if (first) goto("/admin/certification-providers", "error", first);
  const supabase = await serverClient();
  if (id) {
    if (!isUuid(id)) goto("/admin/certification-providers", "error", "That provider could not be found.");
    const { data, error } = await supabase.from("certification_providers").update({ name: v.name, website_url: v.websiteUrl, position: v.position }).eq("id", id).select("id");
    if (error || !data?.length) goto("/admin/certification-providers", "error", "The provider could not be saved.");
  } else {
    if (!v.slug) goto("/admin/certification-providers", "error", "Use letters or numbers in the name.");
    const { error } = await supabase.from("certification_providers").insert({ name: v.name, slug: v.slug, website_url: v.websiteUrl, position: v.position });
    if (error) goto("/admin/certification-providers", "error", error.code === "23505" ? "A provider with that name already exists." : "The provider could not be saved.");
  }
  await logActivity(admin, id ? "provider.update" : "provider.create", "provider", id, v.name);
  refreshPublic();
  goto("/admin/certification-providers", "saved");
}

export async function deleteProvider(fd: FormData) {
  const admin = await requireRole(ACCESS.providers);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto("/admin/certification-providers", "error", "That provider could not be found.");
  const supabase = await serverClient();
  const { count } = await supabase.from("certifications").select("id", { count: "exact", head: true }).eq("provider_id", id);
  if (count) goto("/admin/certification-providers", "error", `${count} ${count === 1 ? "certification still uses" : "certifications still use"} this provider. Choose another provider on ${count === 1 ? "it" : "them"} first.`);
  const { error } = await supabase.from("certification_providers").delete().eq("id", id);
  if (error) goto("/admin/certification-providers", "error", error.code === "23514" ? "A published certification still uses this provider. Choose another provider on it first." : "The provider could not be deleted.");
  await logActivity(admin, "provider.delete", "provider", id);
  refreshPublic();
  goto("/admin/certification-providers", "saved");
}

// ---------- certifications ----------

export async function saveCertification(_prev: CatalogState, fd: FormData): Promise<CatalogState> {
  const admin = await requireRole(ACCESS.certifications);
  const rawId = str(fd, "id", 40);
  if (rawId && !isUuid(rawId)) return { error: "That certification could not be found." };
  const { value: v, errors } = parseCertificationForm(fd);
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };
  const bad = await missingMedia([v.badge, v.banner]);
  if (bad) return { error: bad, errors: { badge: bad } };

  const row = {
    slug: v.slug, name: v.name, provider_id: v.providerId, category_id: v.categoryId, summary: v.summary, description: v.description, skills: v.skills,
    intended_audience: v.intendedAudience, prerequisites: v.prerequisites, badge_path: v.badge, banner_path: v.banner,
    official_url: v.officialUrl, exam_code: v.examCode, exam_duration: v.examDuration, exam_format: v.examFormat, official_exam_fee: v.officialExamFee,
    exam_domains: v.examDomains, validity: v.validity, docs_url: v.docsUrl,
    prep_available: v.prepAvailable, exam_guidance: v.examGuidance, exam_fee_included: v.examFeeIncluded, practice_tests: v.practiceTests,
    training_details: v.trainingDetails, study_resources: v.studyResources, is_featured: v.isFeatured,
    status: v.status, seo_title: v.seoTitle, seo_description: v.seoDescription,
  };
  const supabase = await serverClient();
  const id = rawId || randomUUID();
  // The certification row and its FAQs are saved by ONE database call, so a failure changes nothing.
  const saved = await supabase.rpc("save_certification", {
    p_id: id,
    p: { is_new: !rawId, row, faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })) },
  });
  if (saved.error) {
    if (saved.error.code === "23505") return { error: "Fix the highlighted fields and save again.", errors: { slug: "Another certification already uses that web address." } };
    if (saved.error.code === "23514") return { error: "Fix the highlighted fields and save again.", errors: { providerId: "Choose the issuing provider before publishing. Public pages always name the issuer." } };
    if (saved.error.code === "42501") return { error: rawId ? "That certification was not found (it may have been deleted in another tab), or you do not have permission to change it." : "You do not have permission to create certifications." };
    return { error: `The certification could not be saved: ${saved.error.message}` };
  }
  await logActivity(admin, rawId ? "certification.update" : "certification.create", "certification", id, `${v.name} (${v.status})`);
  refreshPublic();
  redirect(`/admin/certifications/${id}?saved=1`);
}

export async function setCertificationStatus(fd: FormData) {
  const admin = await requireRole(ACCESS.certifications);
  const id = str(fd, "id", 40), status = str(fd, "status", 20);
  if (!isUuid(id) || !(PROGRAM_STATUSES as readonly string[]).includes(status)) goto("/admin/certifications", "error", "That change could not be made.");
  const supabase = await serverClient();
  if (status === "published") {
    const { data: c } = await supabase.from("certifications").select("provider_id").eq("id", id).maybeSingle();
    if (!c?.provider_id) goto("/admin/certifications", "error", "Choose the issuing provider on the certification before publishing it. Public pages always name the issuer.");
  }
  const { data, error } = await supabase.from("certifications").update({ status }).eq("id", id).select("id");
  if (error || !data?.length) goto("/admin/certifications", "error", "The certification could not be updated.");
  await logActivity(admin, `certification.${status}`, "certification", id);
  refreshPublic();
  goto("/admin/certifications", "saved");
}

export async function deleteCertification(fd: FormData) {
  const admin = await requireRole(ACCESS.certifications);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto("/admin/certifications", "error", "That certification could not be found.");
  const supabase = await serverClient();
  const { data } = await supabase.from("certifications").select("name").eq("id", id).maybeSingle();
  const { error } = await supabase.from("certifications").delete().eq("id", id);
  if (error) goto(`/admin/certifications/${id}`, "error", "The certification could not be deleted.");
  await logActivity(admin, "certification.delete", "certification", id, data?.name ?? "");
  refreshPublic();
  goto("/admin/certifications", "saved");
}
