import { FIELDS, IMAGE_KEYS, MAX_PICKS, mergeContent, parseContent, safeHref, type HomeSectionKey, type SectionContent } from "@/lib/home-sections";
import { readRows, text, type ProgramErrors } from "./program-form";

/**
 * One section's edit form to typed content. Pure (no Next, no Supabase), so it is unit tested. Only the fields a section owns are read
 * (FIELDS), a half-filled button or metric is an error the form shows beside the field, and an empty field falls back to the default copy.
 */
const LINK_HINT = "Enter a site path like /programs or a full https:// address.";

export function readSectionForm(key: HomeSectionKey, fd: FormData): { content: SectionContent; imagePath: string; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const own = new Set<string>(FIELDS[key]);
  const raw: Record<string, unknown> = {};

  if (own.has("title")) raw.title = text(fd, "title", 120);
  if (own.has("lead")) raw.lead = text(fd, "lead", 400);
  if (own.has("body")) raw.body = text(fd, "body", 9000).split(/\r?\n\s*\r?\n/);
  for (const which of ["primary", "secondary"] as const) {
    if (!own.has(which)) continue;
    const label = text(fd, `${which}Label`, 40), href = text(fd, `${which}Href`, 300);
    if (label !== "" && href === "") errors[`${which}Href`] = "Add where the button goes, or clear its label.";
    else if (href !== "" && label === "") errors[`${which}Label`] = "Add a label for the button, or clear where it goes.";
    else if (href !== "" && safeHref(href) === "") errors[`${which}Href`] = LINK_HINT;
    raw[which] = { label, href };
  }
  if (own.has("metrics")) {
    const rows = readRows(fd, "metrics").map((r) => ({ label: (r.label ?? "").trim(), value: (r.value ?? "").trim(), description: (r.description ?? "").trim() })).filter((r) => r.label || r.value || r.description);
    if (rows.some((r) => !r.label || !r.value)) errors.metrics = "Every metric needs a label and a value. Only enter verified figures.";
    raw.metrics = rows;
  }
  if (own.has("steps")) {
    const rows = readRows(fd, "steps").map((r) => ({ name: (r.name ?? "").trim(), body: (r.body ?? "").trim() })).filter((r) => r.name || r.body);
    if (rows.some((r) => !r.name)) errors.steps = "Every step needs a name.";
    raw.steps = rows;
  }
  if (own.has("ids")) {
    // Ticked items, ordered by their number (blank sorts last, then list order). Unticked items are not picked at all.
    const picked = fd.getAll("pick").filter((v): v is string => typeof v === "string");
    const order = (id: string) => { const n = Number(text(fd, `order:${id}`, 4)); return Number.isFinite(n) && n > 0 ? n : Infinity; };
    const sorted = picked.map((id, i) => ({ id, i, n: order(id) })).sort((a, b) => a.n - b.n || a.i - b.i).map((x) => x.id);
    if (sorted.length > MAX_PICKS) errors.pick = `Pick at most ${MAX_PICKS} items.`;
    raw.ids = sorted;
  }
  const content = mergeContent(key, parseContent(key, raw));
  return { content, imagePath: IMAGE_KEYS.includes(key) ? text(fd, "image", 80) : "", errors };
}
