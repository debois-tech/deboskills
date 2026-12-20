import { batchIsOpen, type DeliveryMode, type Program, type SkillLevel } from "@/lib/data/types";

/** Client-safe: the /programs filters run in the browser (so the page itself can stay cached), over this slim per-program summary. */
type ProgramFilters = { category: string; tech: string; level: string; mode: string; open: boolean };
export type ProgramFacet = { id: string; category: string; tools: string[]; level: SkillLevel | null; modes: DeliveryMode[]; open: boolean };

export const programFacet = (p: Program): ProgramFacet => ({
  id: p.id, category: p.categorySlug, tools: p.tools, level: p.level,
  modes: [p.mode, ...p.batches.map((b) => b.mode)].filter((m): m is DeliveryMode => Boolean(m)),
  open: p.batches.some((b) => batchIsOpen(b)),
});

/** Reads ?category=&tech=&level=&mode=&open=1 from the URL. Unknown values simply match nothing (they are never trusted as markup or SQL). */
export function parseProgramFilters(sp: { get(k: string): string | null }): ProgramFilters {
  const one = (k: string) => sp.get(k)?.slice(0, 80) ?? "";
  return { category: one("category"), tech: one("tech"), level: one("level"), mode: one("mode"), open: one("open") === "1" };
}

export const hasFilters = (f: ProgramFilters) => Boolean(f.category || f.tech || f.level || f.mode || f.open);

/** The ids of the programs that pass every active filter. */
export function matchingIds(facets: ProgramFacet[], f: ProgramFilters): Set<string> {
  return new Set(facets.filter((p) =>
    (!f.category || p.category === f.category) &&
    (!f.tech || p.tools.some((t) => t.toLowerCase() === f.tech.toLowerCase())) &&
    (!f.level || p.level === (f.level as SkillLevel)) &&
    (!f.mode || p.modes.includes(f.mode as DeliveryMode)) &&
    (!f.open || p.open)).map((p) => p.id));
}
