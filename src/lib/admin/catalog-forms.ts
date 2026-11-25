import { BATCH_STATUSES, DELIVERY_MODES, EVENT_PHASES, EVENT_TYPES, INTERNSHIP_PHASES, PROGRAM_STATUSES, type BatchStatus, type DeliveryMode, type EventPhase, type EventType, type InternshipPhase, type ProgramStatus } from "@/lib/data/types";
import { isUuid } from "@/lib/ids";
import { fromLocalInput } from "@/lib/format";
import { httpUrl } from "@/lib/url";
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

// ---------- internships ----------
export type InternshipInput = {
  title: string; slug: string; summary: string; description: string; domain: string; duration: string; eligibility: string; mode: DeliveryMode | null;
  applicationDeadline: string | null; responsibilities: string[]; skills: string[]; projects: string[]; outcomes: string[]; structure: string; applicationProcess: string;
  phase: InternshipPhase; status: ProgramStatus; isFeatured: boolean; seoTitle: string; seoDescription: string;
  faqs: { question: string; answer: string; isPublished: boolean }[];
};

export function parseInternshipForm(fd: FormData): { value: InternshipInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const title = text(fd, "title", 120);
  const slug = slugify(text(fd, "slug", 120) || title);
  if (!title) errors.title = "Enter a title.";
  if (!slug) errors.slug = "Enter a web address (slug) using letters and numbers.";
  const modeRaw = text(fd, "mode", 20);
  if (modeRaw && !pick(DELIVERY_MODES, modeRaw)) errors.mode = "Choose a format from the list.";
  const faqs = readRows(fd, "faqs")
    .map((r) => ({ question: (r.question ?? "").trim().slice(0, 300), answer: (r.answer ?? "").trim().slice(0, 3000), isPublished: r.isPublished === "on" }))
    .filter((f) => f.question || f.answer);
  if (faqs.some((f) => !f.question || !f.answer)) errors.faqs = "Every FAQ needs both a question and an answer.";
  return {
    errors,
    value: {
      title, slug, summary: text(fd, "summary", 400), description: text(fd, "description", 8000), domain: text(fd, "domain", 80), duration: text(fd, "duration", 60),
      eligibility: text(fd, "eligibility", 2000), mode: pick(DELIVERY_MODES, modeRaw), applicationDeadline: isoDate(fd, "applicationDeadline", errors, "the application deadline"),
      responsibilities: lines(text(fd, "responsibilities", 4000)), skills: lines(text(fd, "skills", 3000)), projects: lines(text(fd, "projects", 4000)), outcomes: lines(text(fd, "outcomes", 4000)),
      structure: text(fd, "structure", 4000), applicationProcess: text(fd, "applicationProcess", 4000),
      phase: pick(INTERNSHIP_PHASES, text(fd, "phase", 20)) ?? "upcoming", status: pick(PROGRAM_STATUSES, text(fd, "status", 20)) ?? "draft",
      isFeatured: checked(fd, "isFeatured"), seoTitle: text(fd, "seoTitle", 70), seoDescription: text(fd, "seoDescription", 170), faqs,
    },
  };
}

// ---------- events ----------
export type EventInput = {
  title: string; slug: string; summary: string; description: string; type: EventType; mode: DeliveryMode | null; venue: string;
  startsAt: string | null; endsAt: string | null; agenda: string[]; registrationDeadline: string | null; capacity: number | null; banner: string;
  isFeatured: boolean; phase: EventPhase; status: ProgramStatus; seoTitle: string; seoDescription: string;
  speakers: { name: string; designation: string; bio: string }[];
  resources: { title: string; url: string }[];
  faqs: { question: string; answer: string; isPublished: boolean }[];
};

export function parseEventForm(fd: FormData): { value: EventInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const title = text(fd, "title", 120);
  const slug = slugify(text(fd, "slug", 120) || title);
  if (!title) errors.title = "Enter a title.";
  if (!slug) errors.slug = "Enter a web address (slug) using letters and numbers.";
  const modeRaw = text(fd, "mode", 20);
  if (modeRaw && !pick(DELIVERY_MODES, modeRaw)) errors.mode = "Choose a format from the list.";

  const when = (k: string, label: string) => {
    const raw = text(fd, k, 16);
    if (!raw) return null;
    const iso = fromLocalInput(raw);
    if (!iso) errors[k] = `Enter ${label} as a date and time.`;
    return iso;
  };
  const startsAt = when("startsAt", "the start"), endsAt = when("endsAt", "the end");
  if (startsAt && endsAt && endsAt < startsAt) errors.endsAt = "The end cannot be before the start.";

  const capRaw = text(fd, "capacity", 7).replace(/\s/g, "");
  let capacity: number | null = null;
  if (capRaw) { if (/^\d{1,6}$/.test(capRaw) && Number(capRaw) > 0) capacity = Number(capRaw); else errors.capacity = "Capacity must be a whole number above zero, or empty for unlimited."; }

  const speakers = readRows(fd, "speakers")
    .map((r) => ({ name: (r.name ?? "").trim().slice(0, 120), designation: (r.designation ?? "").trim().slice(0, 160), bio: (r.bio ?? "").trim().slice(0, 2000) }))
    .filter((s) => s.name || s.designation || s.bio);
  if (speakers.some((s) => !s.name)) errors.speakers = "Every speaker needs a name.";
  const resources = readRows(fd, "resources")
    .map((r) => ({ title: (r.title ?? "").trim().slice(0, 160), url: httpUrl((r.url ?? "").trim().slice(0, 300)) }))
    .filter((r) => r.title || r.url);
  if (resources.some((r) => !r.title || !r.url)) errors.resources = "Every resource needs a title and a full web address starting with https://.";
  const faqs = readRows(fd, "faqs")
    .map((r) => ({ question: (r.question ?? "").trim().slice(0, 300), answer: (r.answer ?? "").trim().slice(0, 3000), isPublished: r.isPublished === "on" }))
    .filter((f) => f.question || f.answer);
  if (faqs.some((f) => !f.question || !f.answer)) errors.faqs = "Every FAQ needs both a question and an answer.";

  return {
    errors,
    value: {
      title, slug, summary: text(fd, "summary", 400), description: text(fd, "description", 8000), type: pick(EVENT_TYPES, text(fd, "type", 20)) ?? "workshop", mode: pick(DELIVERY_MODES, modeRaw),
      venue: text(fd, "venue", 600), startsAt, endsAt, agenda: lines(text(fd, "agenda", 4000)), registrationDeadline: isoDate(fd, "registrationDeadline", errors, "the registration deadline"), capacity,
      banner: text(fd, "banner", 80), isFeatured: checked(fd, "isFeatured"), phase: pick(EVENT_PHASES, text(fd, "phase", 30)) ?? "upcoming", status: pick(PROGRAM_STATUSES, text(fd, "status", 20)) ?? "draft",
      seoTitle: text(fd, "seoTitle", 70), seoDescription: text(fd, "seoDescription", 170),
      speakers, resources: resources.map((r) => ({ title: r.title, url: r.url ?? "" })), faqs,
    },
  };
}
