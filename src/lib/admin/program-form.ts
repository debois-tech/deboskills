import { BATCH_STATUSES, DELIVERY_MODES, PROGRAM_STATUSES, SKILL_LEVELS, type BatchStatus, type DeliveryMode, type ProgramStatus, type SkillLevel } from "@/lib/data/types";

/** Pure parsing and validation of the admin program form. Kept free of Next and Supabase so it can be unit tested. */
export type ProgramInput = {
  title: string; slug: string; category: string; summary: string; overview: string; duration: string;
  mode: DeliveryMode | null; level: SkillLevel | null; targetAudience: string; prerequisites: string; eligibility: string;
  outcomes: string[]; tools: string[]; feeText: string; feeInclusions: string; status: ProgramStatus; seoTitle: string; seoDescription: string;
  modules: { title: string; topics: string[]; tools: string[]; deliverable: string }[];
  batches: { startDate: string; mode: DeliveryMode | null; feeText: string; status: BatchStatus }[];
  faqs: { question: string; answer: string; isPublished: boolean }[];
};
export type ProgramErrors = Partial<Record<string, string>>;

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** One item per non-blank line, trimmed, capped. */
export const lines = (s: string, max = 40) => s.split(/\r?\n/).map((l) => l.trim().slice(0, 200)).filter(Boolean).slice(0, max);

type Rows = Record<string, string>[];
/** Reads repeated fields named `prefix[0][key]`, `prefix[1][key]`... into rows, in index order. Removed rows leave harmless gaps. */
export function readRows(fd: FormData, prefix: string): Rows {
  const re = new RegExp(`^${prefix}\\[(\\d+)\\]\\[(\\w+)\\]$`);
  const byIndex = new Map<number, Record<string, string>>();
  for (const [k, v] of fd.entries()) {
    const m = re.exec(k);
    if (!m || typeof v !== "string") continue;
    const i = Number(m[1]);
    byIndex.set(i, { ...(byIndex.get(i) ?? {}), [m[2]]: v });
  }
  return [...byIndex.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r).slice(0, 60);
}

const pick = <T extends string>(list: readonly T[], v: string): T | null => (list as readonly string[]).includes(v) ? (v as T) : null;
const text = (fd: FormData, k: string, max: number) => { const v = fd.get(k); return typeof v === "string" ? v.trim().slice(0, max) : ""; };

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

  const modules = readRows(fd, "modules")
    .map((r) => ({ title: (r.title ?? "").trim().slice(0, 160), topics: lines(r.topics ?? ""), tools: lines(r.tools ?? ""), deliverable: (r.deliverable ?? "").trim().slice(0, 300) }))
    .filter((m) => m.title || m.topics.length || m.tools.length || m.deliverable);
  if (modules.some((m) => !m.title)) errors.modules = "Every module needs a title.";

  const batches = readRows(fd, "batches")
    .map((r) => ({ startDate: (r.startDate ?? "").trim(), mode: pick(DELIVERY_MODES, r.mode ?? ""), feeText: (r.feeText ?? "").trim().slice(0, 120), status: pick(BATCH_STATUSES, r.status ?? "") ?? ("upcoming" as BatchStatus) }))
    .filter((b) => b.startDate || b.mode || b.feeText);
  if (batches.some((b) => b.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(b.startDate))) errors.batches = "Enter batch dates as a full date.";

  const faqs = readRows(fd, "faqs")
    .map((r) => ({ question: (r.question ?? "").trim().slice(0, 300), answer: (r.answer ?? "").trim().slice(0, 3000), isPublished: r.isPublished === "on" }))
    .filter((f) => f.question || f.answer);
  if (faqs.some((f) => !f.question || !f.answer)) errors.faqs = "Every FAQ needs both a question and an answer.";

  return {
    errors,
    value: {
      title, slug, category: text(fd, "category", 80), summary: text(fd, "summary", 400), overview: text(fd, "overview", 8000), duration: text(fd, "duration", 60),
      mode: pick(DELIVERY_MODES, modeRaw), level: pick(SKILL_LEVELS, levelRaw),
      targetAudience: text(fd, "targetAudience", 2000), prerequisites: text(fd, "prerequisites", 2000), eligibility: text(fd, "eligibility", 2000),
      outcomes: lines(text(fd, "outcomes", 6000)), tools: lines(text(fd, "tools", 3000)), feeText: text(fd, "feeText", 120), feeInclusions: text(fd, "feeInclusions", 2000),
      status, seoTitle: text(fd, "seoTitle", 70), seoDescription: text(fd, "seoDescription", 170), modules, batches, faqs,
    },
  };
}

/** Detects the real image type from the first bytes, ignoring the client-supplied MIME type and file name. */
export function sniffImage(b: Uint8Array): { ext: "png" | "jpg" | "webp"; type: string } | null {
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", type: "image/png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

/** CSV cell: quoted, quotes doubled, and a leading = + - @ or tab/CR is neutralised so a spreadsheet never runs it as a formula. */
export function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
