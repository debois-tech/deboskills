import { CERT_RELATIONSHIPS, DELIVERY_MODES, PROGRAM_STATUSES, SKILL_LEVELS, type CertRelationship, type DeliveryMode, type ProgramStatus, type SkillLevel } from "@/lib/data/types";
import { isUuid } from "@/lib/ids";
import { BOOKLET_MAX_CHARS, LESSON_TYPES, type StoredLesson } from "@/lib/lessons";
import { videoLinkProblem } from "@/lib/student/youtube";
import { httpUrl } from "@/lib/url";

/** Pure parsing and validation of the admin forms. Kept free of Next and Supabase so it can be unit tested. */
export type ProgramInput = {
  title: string; slug: string; categoryId: string | null; summary: string; overview: string; duration: string;
  mode: DeliveryMode | null; level: SkillLevel | null; targetAudience: string; prerequisites: string; eligibility: string;
  outcomes: string[]; tools: string[]; projects: string[]; methodology: string;
  feeAmount: number | null; discountedFeeAmount: number | null; installmentText: string; paymentInstructions: string; feeInclusions: string;
  registrationDeadline: string | null; isFeatured: boolean;
  /** raw media paths; the action checks them against the media library */
  image: string; banner: string; socialImage: string;
  status: ProgramStatus; seoTitle: string; seoDescription: string;
  modules: { title: string; topics: string[]; tools: string[]; deliverable: string }[];
  faqs: { question: string; answer: string; isPublished: boolean }[];
  certifications: { certificationId: string; relationship: CertRelationship }[];
  tagIds: string[]; isPaid: boolean; talkToUs: boolean; venue: string;
  /** what enrolled students get; a lesson keeps its id across saves so their progress stays attached to it */
  content: { lessons: (StoredLesson & { section: string; preview: boolean })[]; booklet: string; links: { title: string; url: string }[] };
};
export type ProgramErrors = Partial<Record<string, string>>;

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** One item per non-blank line, trimmed, capped. */
export const lines = (s: string, max = 40, unique = true) => {
  const all = s.split(/\r?\n/).map((l) => l.trim().slice(0, 200)).filter(Boolean);
  return (unique ? [...new Set(all)] : all).slice(0, max);
};

type Rows = Record<string, string>[];
/** Reads repeated fields named `prefix[0][key]`, `prefix[1][key]`... into rows, in index order. Removed rows leave harmless gaps. */
export function readRows(fd: FormData, prefix: string, max = 60): Rows {
  const re = new RegExp(`^${prefix}\\[(\\d+)\\]\\[(\\w+)\\]$`);
  const byIndex = new Map<number, Record<string, string>>();
  for (const [k, v] of fd.entries()) {
    const m = re.exec(k);
    if (!m || typeof v !== "string") continue;
    const i = Number(m[1]);
    byIndex.set(i, { ...(byIndex.get(i) ?? {}), [m[2]]: v });
  }
  return [...byIndex.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r).slice(0, max);
}

export const pick = <T extends string>(list: readonly T[], v: string): T | null => (list as readonly string[]).includes(v) ? (v as T) : null;
/** Browsers submit textarea line breaks as CRLF; normalise to LF first so the limit counts what the author sees (and the booklet box's own counter) and nothing is cut silently. */
export const text = (fd: FormData, k: string, max: number) => { const v = fd.get(k); return typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, max) : ""; };
export const checked = (fd: FormData, k: string) => fd.get(k) === "on";

/** Whole rupees from a form field ("12,500" or "₹12500"). Empty = not published (null). Anything else that is not a whole number is an error. */
export function money(fd: FormData, k: string, errors: ProgramErrors, label: string): number | null {
  const raw = text(fd, k, 20).replace(/[,\s₹]/g, "");
  if (!raw) return null;
  if (!/^\d{1,8}$/.test(raw)) { errors[k] = `${label} must be a whole number of rupees, like 12500.`; return null; }
  return Number(raw);
}

/** A YYYY-MM-DD date from a date input. Empty = null. */
export function isoDate(fd: FormData, k: string, errors: ProgramErrors, label: string): string | null {
  const raw = text(fd, k, 10);
  if (!raw) return null;
  const d = new Date(`${raw}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== raw) { errors[k] = `Enter ${label} as a full date.`; return null; }
  return raw;
}

export function parseProgramForm(fd: FormData): { value: ProgramInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const title = text(fd, "title", 120);
  const slug = slugify(text(fd, "slug", 120) || title);
  if (!title) errors.title = "Enter a title.";
  if (!slug) errors.slug = "Enter a web address (slug) using letters and numbers.";
  const status = pick(PROGRAM_STATUSES, text(fd, "status", 20)) ?? "draft";
  const modeRaw = text(fd, "mode", 20), levelRaw = text(fd, "level", 20);
  if (modeRaw && !pick(DELIVERY_MODES, modeRaw)) errors.mode = "Choose a format from the list.";
  if (levelRaw && !pick(SKILL_LEVELS, levelRaw)) errors.level = "Choose a level from the list.";
  const categoryRaw = text(fd, "categoryId", 40);
  if (categoryRaw && !isUuid(categoryRaw)) errors.categoryId = "Choose a category from the list.";

  const feeAmount = money(fd, "feeAmount", errors, "The fee");
  const discountedFeeAmount = money(fd, "discountedFeeAmount", errors, "The discounted fee");
  if (discountedFeeAmount != null && feeAmount == null) errors.feeAmount = "Enter the full fee too, so the discount has something to compare with.";
  else if (discountedFeeAmount != null && feeAmount != null && discountedFeeAmount > feeAmount) errors.discountedFeeAmount = "The discounted fee cannot be higher than the fee.";
  const registrationDeadline = isoDate(fd, "registrationDeadline", errors, "the registration deadline");

  const modules = readRows(fd, "modules")
    .map((r) => ({ title: (r.title ?? "").trim().slice(0, 160), topics: lines(r.topics ?? ""), tools: lines(r.tools ?? ""), deliverable: (r.deliverable ?? "").trim().slice(0, 300) }))
    .filter((m) => m.title || m.topics.length || m.tools.length || m.deliverable);
  if (modules.some((m) => !m.title)) errors.modules = "Every module needs a title.";

  const faqs = readRows(fd, "faqs")
    .map((r) => ({ question: (r.question ?? "").trim().slice(0, 300), answer: (r.answer ?? "").trim().slice(0, 3000), isPublished: r.isPublished === "on" }))
    .filter((f) => f.question || f.answer);
  if (faqs.some((f) => !f.question || !f.answer)) errors.faqs = "Every FAQ needs both a question and an answer.";

  // Linked certifications: one ticked checkbox per certification (`cert`), each with its own relationship select (`rel:<id>`).
  const certifications = [...new Set(fd.getAll("cert").filter((v): v is string => typeof v === "string" && isUuid(v)))]
    .map((certificationId) => ({ certificationId, relationship: pick(CERT_RELATIONSHIPS, text(fd, `rel:${certificationId}`, 30)) ?? ("preparation" as CertRelationship) }));

  const lessonRows = readRows(fd, "lessons", 501);
  // A link that was already stored keeps working as it did, so an old Vimeo or Drive lesson does not block saving the fee.
  const stored = new Set(lessonRows.map((r) => (r.saved ?? "").trim()).filter((u) => u && httpUrl(u)));
  // A lesson is a video OR a booklet: only the active type's field is kept, whatever else the form carried.
  const lessons = lessonRows
    .map((r) => {
      const typeRaw = (r.type ?? "").trim(), type = pick(LESSON_TYPES, typeRaw);
      const base = { id: isUuid(r.id ?? "") ? r.id : crypto.randomUUID(), title: (r.title ?? "").trim().slice(0, 200), section: (r.section ?? "").trim().slice(0, 120), preview: r.preview === "on" };
      const video_url = (r.video_url ?? "").trim().slice(0, 300), body = (r.body ?? "").replace(/\r\n?/g, "\n").trim(); // over-limit is an error below, never a silent cut
      return { badType: typeRaw && !type, l: type === "booklet" ? { ...base, type: "booklet" as const, body } : { ...base, type: "video" as const, video_url } };
    })
    .filter(({ l }) => l.title || (l.type === "booklet" ? l.body : l.video_url));
  for (const [i, { badType, l }] of lessons.entries()) {
    const tooLong = l.type === "booklet" && l.body.length > BOOKLET_MAX_CHARS;
    const problem = badType ? "Choose Video or Booklet." : l.title ? (tooLong ? `The booklet is ${l.body.length.toLocaleString("en-IN")} characters; the most a booklet can hold is ${BOOKLET_MAX_CHARS.toLocaleString("en-IN")}. Shorten it or split it into two lessons.` : l.type === "booklet" || stored.has(l.video_url) ? "" : videoLinkProblem(l.video_url)) : "Give this lesson a title.";
    if (problem) { errors.lessons = `Lesson ${i + 1}${l.title ? ` (${l.title})` : ""}: ${problem}`; break; }
  }
  if (lessons.reduce((n, { l }) => n + (l.type === "booklet" ? l.body.length : 0), 0) > 1_000_000) errors.lessons = "The booklets together are too long (over 1,000,000 characters). Shorten or split them.";
  if (lessons.length > 500) errors.lessons = "A program can have up to 500 lessons.";
  const links = readRows(fd, "links")
    .map((r) => ({ title: (r.title ?? "").trim().slice(0, 160), url: httpUrl((r.url ?? "").trim().slice(0, 300)) }))
    .filter((l) => l.title || l.url !== "");
  if (links.some((l) => !l.title || !l.url)) errors.links = "Every link needs a title and a full web address starting with https://.";

  return {
    errors,
    value: {
      tagIds: readTagIds(fd), isPaid: checked(fd, "isPaid"), talkToUs: checked(fd, "talkToUs"), venue: text(fd, "venue", 600),
      content: { lessons: lessons.map(({ l }) => l), booklet: checked(fd, "removeBooklet") ? "" : text(fd, "booklet", 100000), links: links.map((l) => ({ ...l, url: l.url ?? "" })) },
      title, slug, categoryId: categoryRaw && isUuid(categoryRaw) ? categoryRaw : null, summary: text(fd, "summary", 400), overview: text(fd, "overview", 8000), duration: text(fd, "duration", 60),
      mode: pick(DELIVERY_MODES, modeRaw), level: pick(SKILL_LEVELS, levelRaw),
      targetAudience: text(fd, "targetAudience", 2000), prerequisites: text(fd, "prerequisites", 2000), eligibility: text(fd, "eligibility", 2000),
      outcomes: lines(text(fd, "outcomes", 6000)), tools: lines(text(fd, "tools", 3000)), projects: lines(text(fd, "projects", 4000)), methodology: text(fd, "methodology", 4000),
      feeAmount, discountedFeeAmount, installmentText: text(fd, "installmentText", 1000), paymentInstructions: text(fd, "paymentInstructions", 2000), feeInclusions: text(fd, "feeInclusions", 2000),
      registrationDeadline, isFeatured: checked(fd, "isFeatured"),
      image: text(fd, "image", 80), banner: text(fd, "banner", 80), socialImage: text(fd, "socialImage", 80),
      status, seoTitle: text(fd, "seoTitle", 70), seoDescription: text(fd, "seoDescription", 170), modules, faqs, certifications,
    },
  };
}

/** Ticked tag checkboxes: uuids only, each once. */
export const readTagIds = (fd: FormData) => [...new Set(fd.getAll("tagIds").filter((v): v is string => typeof v === "string" && isUuid(v)))].slice(0, 100);

/** CSV cell: quoted, quotes doubled, and a leading = + - @ or tab/CR is neutralised so a spreadsheet never runs it as a formula. */
export function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
