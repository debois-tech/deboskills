import type { Batch, BatchStatus, DeliveryMode, Faq, Module, Program, ProgramStatus, SkillLevel } from "./types";

/** The nested select used everywhere a full program is read. */
export const PROGRAM_SELECT = "*, program_modules(*), batches(*), faqs(*)";

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const rows = (v: unknown): Row[] => (Array.isArray(v) ? (v as Row[]) : []);

/** Database row (snake_case, with nested relations) to the Program shape the UI uses. */
export function rowToProgram(r: Row): Program {
  const modules: Module[] = rows(r.program_modules)
    .sort((a, b) => Number(a.position) - Number(b.position))
    .map((m) => ({ title: str(m.title), topics: arr(m.topics), tools: arr(m.tools), deliverable: str(m.deliverable) }));
  const batches: Batch[] = rows(r.batches)
    .sort((a, b) => str(a.start_date).localeCompare(str(b.start_date)))
    .map((b) => ({ startDate: b.start_date ? str(b.start_date) : null, mode: (b.mode as DeliveryMode) ?? null, feeText: str(b.fee_text), status: b.status as BatchStatus }));
  const faqs: Faq[] = rows(r.faqs)
    .sort((a, b) => Number(a.position) - Number(b.position))
    .map((f) => ({ id: str(f.id), question: str(f.question), answer: str(f.answer), programId: str(r.id), isPublished: f.is_published === true }));
  return {
    id: str(r.id), slug: str(r.slug), title: str(r.title), summary: str(r.summary), overview: str(r.overview), category: str(r.category),
    duration: str(r.duration), mode: (r.mode as DeliveryMode) ?? null, level: (r.level as SkillLevel) ?? null,
    targetAudience: str(r.target_audience), prerequisites: str(r.prerequisites), eligibility: str(r.eligibility),
    outcomes: arr(r.outcomes), tools: arr(r.tools), feeText: str(r.fee_text), feeInclusions: str(r.fee_inclusions),
    imagePath: str(r.image_path), status: r.status as ProgramStatus, seoTitle: str(r.seo_title), seoDescription: str(r.seo_description),
    modules, batches, faqs,
  };
}

/** Public URL of an uploaded program image, or "" when none is set or Supabase is not configured. */
export function programImageUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base.replace(/\/$/, "")}/storage/v1/object/public/program-images/${path}` : "";
}
