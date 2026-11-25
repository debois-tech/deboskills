import { BATCH_STATUSES, DELIVERY_MODES, PROGRAM_STATUSES, type BatchStatus, type DeliveryMode, type ProgramStatus } from "@/lib/data/types";
import { isUuid } from "@/lib/ids";
import { checked, isoDate, lines, money, pick, readRows, slugify, text, type ProgramErrors } from "./program-form";

/** Parsing and validation for batches, certification providers and certifications. Pure, so it can be unit tested. */

// ---------- batches ----------
export type BatchInput = {
  programId: string; code: string; startDate: string | null; endDate: string | null; schedule: string; timezone: string; mode: DeliveryMode | null;
  seatsAvailable: number | null; registrationDeadline: string | null; registrationOpen: boolean; feeOverride: number | null; isPublished: boolean; status: BatchStatus;
};

export function parseBatchForm(fd: FormData): { value: BatchInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const programId = text(fd, "programId", 40);
  if (!isUuid(programId)) errors.programId = "Choose the program this batch belongs to.";
  const modeRaw = text(fd, "mode", 20);
  if (modeRaw && !pick(DELIVERY_MODES, modeRaw)) errors.mode = "Choose a format from the list.";
  const startDate = isoDate(fd, "startDate", errors, "the start date"), endDate = isoDate(fd, "endDate", errors, "the end date");
  if (startDate && endDate && endDate < startDate) errors.endDate = "The end date cannot be before the start date.";
  const registrationDeadline = isoDate(fd, "registrationDeadline", errors, "the registration deadline");
  const seatsRaw = text(fd, "seatsAvailable", 6).replace(/\s/g, "");
  let seatsAvailable: number | null = null;
  if (seatsRaw) { if (/^\d{1,5}$/.test(seatsRaw)) seatsAvailable = Number(seatsRaw); else errors.seatsAvailable = "Seats must be a whole number."; }
  const timezone = text(fd, "timezone", 60) || "Asia/Kolkata";
  try { new Intl.DateTimeFormat("en", { timeZone: timezone }); } catch { errors.timezone = "Use a time zone name like Asia/Kolkata."; }
  return {
    errors,
    value: {
      programId, code: text(fd, "code", 40), startDate, endDate, schedule: text(fd, "schedule", 300), timezone, mode: pick(DELIVERY_MODES, modeRaw),
      seatsAvailable, registrationDeadline, registrationOpen: checked(fd, "registrationOpen"), feeOverride: money(fd, "feeOverride", errors, "The batch fee"),
      isPublished: checked(fd, "isPublished"), status: pick(BATCH_STATUSES, text(fd, "status", 30)) ?? "upcoming",
    },
  };
}

// ---------- certification providers ----------
export type ProviderInput = { name: string; slug: string; websiteUrl: string; position: number };

/** Only http(s) addresses are accepted, so a stored link can never be a javascript: URL. */
export function httpUrl(raw: string): string | null {
  if (!raw) return "";
  try { const u = new URL(raw); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; }
}

export function parseProviderForm(fd: FormData): { value: ProviderInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const name = text(fd, "name", 80);
  if (!name) errors.name = "Enter the provider's name.";
  const websiteUrl = httpUrl(text(fd, "websiteUrl", 300));
  if (websiteUrl === null) errors.websiteUrl = "Enter a full web address starting with https://.";
  return { errors, value: { name, slug: slugify(name), websiteUrl: websiteUrl ?? "", position: Math.max(0, Math.min(999, Number(text(fd, "position", 4)) || 0)) } };
}

// ---------- certifications ----------
export type CertificationInput = {
  name: string; slug: string; providerId: string | null; categoryId: string | null; summary: string; description: string; skills: string[];
  intendedAudience: string; prerequisites: string; badge: string; banner: string;
  officialUrl: string; examCode: string; examDuration: string; examFormat: string; officialExamFee: string; examDomains: string[]; validity: string; docsUrl: string;
  prepAvailable: boolean; examGuidance: boolean; examFeeIncluded: boolean; practiceTests: boolean; trainingDetails: string; studyResources: string;
  isFeatured: boolean; status: ProgramStatus; seoTitle: string; seoDescription: string;
  faqs: { question: string; answer: string; isPublished: boolean }[];
};

export function parseCertificationForm(fd: FormData): { value: CertificationInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const name = text(fd, "name", 120);
  const slug = slugify(text(fd, "slug", 120) || name);
  if (!name) errors.name = "Enter the certification's name.";
  if (!slug) errors.slug = "Enter a web address (slug) using letters and numbers.";
  const uuidOrNull = (k: string) => { const v = text(fd, k, 40); if (v && !isUuid(v)) errors[k] = "Choose from the list."; return v && isUuid(v) ? v : null; };
  const providerId = uuidOrNull("providerId"), categoryId = uuidOrNull("categoryId");
  const status = pick(PROGRAM_STATUSES, text(fd, "status", 20)) ?? "draft";
  if (status === "published" && !providerId) errors.providerId = "Choose the issuing provider before publishing. Public pages always name the issuer.";
  const officialUrl = httpUrl(text(fd, "officialUrl", 300)), docsUrl = httpUrl(text(fd, "docsUrl", 300));
  if (officialUrl === null) errors.officialUrl = "Enter a full web address starting with https://.";
  if (docsUrl === null) errors.docsUrl = "Enter a full web address starting with https://.";
  const faqs = readRows(fd, "faqs")
    .map((r) => ({ question: (r.question ?? "").trim().slice(0, 300), answer: (r.answer ?? "").trim().slice(0, 3000), isPublished: r.isPublished === "on" }))
    .filter((f) => f.question || f.answer);
  if (faqs.some((f) => !f.question || !f.answer)) errors.faqs = "Every FAQ needs both a question and an answer.";
  return {
    errors,
    value: {
      name, slug, providerId, categoryId, summary: text(fd, "summary", 400), description: text(fd, "description", 8000), skills: lines(text(fd, "skills", 4000)),
      intendedAudience: text(fd, "intendedAudience", 2000), prerequisites: text(fd, "prerequisites", 2000), badge: text(fd, "badge", 80), banner: text(fd, "banner", 80),
      officialUrl: officialUrl ?? "", examCode: text(fd, "examCode", 40), examDuration: text(fd, "examDuration", 80), examFormat: text(fd, "examFormat", 200),
      officialExamFee: text(fd, "officialExamFee", 80), examDomains: lines(text(fd, "examDomains", 4000)), validity: text(fd, "validity", 200), docsUrl: docsUrl ?? "",
      prepAvailable: checked(fd, "prepAvailable"), examGuidance: checked(fd, "examGuidance"), examFeeIncluded: checked(fd, "examFeeIncluded"), practiceTests: checked(fd, "practiceTests"),
      trainingDetails: text(fd, "trainingDetails", 4000), studyResources: text(fd, "studyResources", 4000), isFeatured: checked(fd, "isFeatured"),
      status, seoTitle: text(fd, "seoTitle", 70), seoDescription: text(fd, "seoDescription", 170), faqs,
    },
  };
}
