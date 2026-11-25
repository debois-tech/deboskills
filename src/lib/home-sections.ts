import { ABOUT, HOME_DEFAULTS } from "@/content/pages";
import { isUuid } from "@/lib/ids";
import { siteHref } from "@/lib/url";

/**
 * The homepage as data: 13 sections, each with a switch, a position and a little content. Pure (no server imports), so the parser, the
 * resolver and the pick rules are unit tested. Stored rows (homepage_sections live, homepage_drafts draft) are untrusted jsonb: everything
 * goes through parseContent(), then is merged over the typed defaults in src/content/pages.ts (HOME_DEFAULTS) by resolveHomepage().
 */

export const HOME_SECTION_KEYS = ["hero", "trust", "about", "programs", "certifications", "why", "internships", "projects", "stories", "mentors", "events", "faqs", "cta"] as const;
export type HomeSectionKey = (typeof HOME_SECTION_KEYS)[number];

export const HOME_SECTION_LABEL: Record<HomeSectionKey, string> = {
  hero: "Hero", trust: "Trust metrics", about: "About DeboSkills", programs: "Featured programs", certifications: "Certifications", why: "Why DeboSkills (method)",
  internships: "Internships", projects: "Student projects", stories: "Student stories", mentors: "Mentors", events: "Workshops and events", faqs: "FAQs", cta: "Closing call to action",
};

/** Sections that show database items and let the admin pick and order them. */
export const PICKER_KEYS = ["programs", "certifications", "internships", "projects", "stories", "mentors", "events", "faqs"] as const;
export type PickerKey = (typeof PICKER_KEYS)[number];
export const isPickerKey = (k: string): k is PickerKey => (PICKER_KEYS as readonly string[]).includes(k);
export const isHomeKey = (k: string): k is HomeSectionKey => (HOME_SECTION_KEYS as readonly string[]).includes(k);

/** Most items an admin can pick for one section. Without picks a section shows a few featured items (FALLBACK_LIMIT). */
export const MAX_PICKS = 12;
export const FALLBACK_LIMIT: Record<PickerKey, number> = { programs: 4, certifications: 4, internships: 4, projects: 4, stories: 4, mentors: 4, events: 4, faqs: 5 };

export type Cta = { label: string; href: string };
export type Metric = { label: string; value: string; description: string };
export type Step = { name: string; body: string };
/** One flat shape for every section; a section only uses (and only stores) the fields listed for it in FIELDS. */
export type SectionContent = { title: string; lead: string; body: string[]; primary: Cta; secondary: Cta; metrics: Metric[]; steps: Step[]; ids: string[] };
export type HomeSection = { key: HomeSectionKey; position: number; isEnabled: boolean; imagePath: string; content: SectionContent };
/** A row as stored (homepage_sections / homepage_drafts). */
export type StoredSection = { key: string; position?: number; is_enabled?: boolean; content?: unknown; image_path?: string };

type Field = keyof SectionContent;
export const FIELDS: Record<HomeSectionKey, readonly Field[]> = {
  hero: ["title", "lead", "primary", "secondary"],
  trust: ["title", "metrics"],
  about: ["title", "body", "primary"],
  programs: ["title", "lead", "ids"], certifications: ["title", "lead", "ids"], internships: ["title", "lead", "ids"], projects: ["title", "lead", "ids"],
  stories: ["title", "lead", "ids"], mentors: ["title", "lead", "ids"], events: ["title", "lead", "ids"],
  why: ["title", "steps"],
  faqs: ["title", "ids"],
  cta: ["title", "lead", "primary", "secondary"],
};
/** Sections that can show a banner image from the media library. */
export const IMAGE_KEYS: readonly HomeSectionKey[] = ["hero", "about"];

const LIMIT = { title: 120, lead: 400, body: 1500, bodyRows: 6, label: 40, metrics: 8, metricLabel: 60, metricValue: 30, metricDesc: 160, steps: 8, stepName: 40, stepBody: 200, href: 300 } as const;

const noCta = (): Cta => ({ label: "", href: "" });
export const emptyContent = (): SectionContent => ({ title: "", lead: "", body: [], primary: noCta(), secondary: noCta(), metrics: [], steps: [], ids: [] });

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** A site path ("/programs") or a web address. Anything else (javascript:, mailto:, protocol-relative //x) is refused and gives "". */
export const safeHref = (raw: unknown): string => siteHref(typeof raw === "string" ? raw : "", LIMIT.href) ?? "";

const cta = (v: unknown): Cta => { const o = obj(v); const label = text(o.label, LIMIT.label), href = safeHref(o.href); return label && href ? { label, href } : noCta(); };

/** Untrusted stored jsonb to the typed content. Fields not listed for this section are dropped; strings are capped; bad links and ids are removed. */
export function parseContent(key: HomeSectionKey, raw: unknown): SectionContent {
  const o = obj(raw), out = emptyContent();
  for (const f of FIELDS[key]) {
    if (f === "title") out.title = text(o.title, LIMIT.title);
    else if (f === "lead") out.lead = text(o.lead, LIMIT.lead);
    else if (f === "body") {
      const src = Array.isArray(o.body) ? o.body : typeof o.body === "string" ? o.body.split(/\n{2,}/) : [];
      out.body = src.map((p) => text(p, LIMIT.body)).filter(Boolean).slice(0, LIMIT.bodyRows);
    } else if (f === "primary") out.primary = cta(o.primary);
    else if (f === "secondary") out.secondary = cta(o.secondary);
    else if (f === "metrics") out.metrics = (Array.isArray(o.metrics) ? o.metrics : []).map((m) => { const r = obj(m); return { label: text(r.label, LIMIT.metricLabel), value: text(r.value, LIMIT.metricValue), description: text(r.description, LIMIT.metricDesc) }; }).filter((m) => m.label && m.value).slice(0, LIMIT.metrics);
    else if (f === "steps") out.steps = (Array.isArray(o.steps) ? o.steps : []).map((s) => { const r = obj(s); return { name: text(r.name, LIMIT.stepName), body: text(r.body, LIMIT.stepBody) }; }).filter((s) => s.name).slice(0, LIMIT.steps);
    else if (f === "ids") out.ids = [...new Set((Array.isArray(o.ids) ? o.ids : []).filter((x): x is string => typeof x === "string" && isUuid(x)))].slice(0, MAX_PICKS);
  }
  return out;
}

/** The typed default content of a section (what shows when nothing is stored). */
export function defaultContent(key: HomeSectionKey): SectionContent {
  const d = HOME_DEFAULTS[key] as Partial<Record<Field, unknown>>;
  const c = parseContent(key, { ...d, body: key === "about" ? [...ABOUT.story.paragraphs] : undefined, primary: key === "about" ? (d as { cta: unknown }).cta : d.primary });
  return c;
}

/** Stored content over the defaults: an empty text, an empty list or a half-filled button falls back to the default; metrics and picks have no default. */
export function mergeContent(key: HomeSectionKey, stored: SectionContent): SectionContent {
  const d = defaultContent(key), usable = (c: Cta) => c.label && c.href;
  return {
    title: stored.title || d.title, lead: stored.lead || d.lead,
    body: stored.body.length ? stored.body : d.body,
    primary: usable(stored.primary) ? stored.primary : d.primary, secondary: usable(stored.secondary) ? stored.secondary : d.secondary,
    metrics: stored.metrics, steps: stored.steps.length ? stored.steps : d.steps, ids: stored.ids,
  };
}

/** Every section, merged over the defaults, in display order. The hero is always first and always on (the page needs its h1). */
export function resolveHomepage(rows: readonly StoredSection[] | null | undefined): HomeSection[] {
  const byKey = new Map((rows ?? []).filter((r) => isHomeKey(r.key)).map((r) => [r.key, r]));
  return HOME_SECTION_KEYS.map((key, i) => {
    const r = byKey.get(key);
    const hero = key === "hero";
    return {
      key,
      position: hero ? -1 : Number.isFinite(r?.position) ? (r!.position as number) : i,
      isEnabled: hero ? true : r ? r.is_enabled !== false : true,
      imagePath: IMAGE_KEYS.includes(key) ? text(r?.image_path, 80) : "",
      content: mergeContent(key, parseContent(key, r?.content)),
      _i: i,
    };
  }).sort((a, b) => a.position - b.position || a._i - b._i).map(({ _i, ...s }) => { void _i; return s; });
}

/** The p argument of the save_homepage_draft SQL function: the full ordered set, content limited to each section's own fields. */
export function toPayload(sections: readonly HomeSection[]) {
  return {
    sections: sections.map((s, i) => ({
      key: s.key, position: s.key === "hero" ? -1 : i, is_enabled: s.key === "hero" ? true : s.isEnabled, image_path: s.imagePath,
      content: Object.fromEntries(FIELDS[s.key].map((f) => [f, s.content[f]])),
    })),
  };
}

/** Two sections are "the same" when they would be stored identically (used to flag which sections differ between draft and live). */
export const sectionFingerprint = (s: HomeSection) => JSON.stringify(toPayload([s]).sections[0], (k, v) => (k === "position" ? undefined : v));

/**
 * Items for a section. Picked ids win, in the order picked (an id that is no longer published is skipped). With no usable pick the section
 * falls back to featured items first, then the default order, cut to `limit`. `pool` narrows the fallback only (events: upcoming ones).
 */
export function pickItems<T extends { id?: string; isFeatured?: boolean }>(items: readonly T[], ids: readonly string[], limit: number, pool: readonly T[] = items): T[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const picked = ids.map((id) => byId.get(id)).filter((x): x is T => x !== undefined);
  if (picked.length) return picked;
  return [...pool].sort((a, b) => Number(!!b.isFeatured) - Number(!!a.isFeatured)).slice(0, limit);
}
