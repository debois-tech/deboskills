import type { LegalSection } from "@/content/pages";
import { paragraphs } from "@/lib/format";

/**
 * Plain-text page bodies. Blank lines separate paragraphs; on the legal pages a line starting with "## " is a section heading.
 * Pure (no Next, no Supabase), so it is unit tested and shared by the public pages and the admin editor.
 */

/** Textareas submit CRLF; stored text uses LF. */
export const normaliseBody = (s: string) => s.replace(/\r\n?/g, "\n").trim();

export function parseSections(body: string): LegalSection[] {
  const out: LegalSection[] = [];
  let cur: LegalSection | null = null;
  for (const block of paragraphs(normaliseBody(body))) {
    const [first, ...rest] = block.split("\n");
    const heading = /^## +(\S.*)$/.exec(first);
    if (heading) {
      cur = { heading: heading[1].trim(), paragraphs: [] };
      out.push(cur);
      if (rest.length) cur.paragraphs.push(rest.join(" ").trim());
      continue;
    }
    if (!cur) { cur = { heading: "", paragraphs: [] }; out.push(cur); } // text before the first heading
    cur.paragraphs.push(block.replace(/\n/g, " "));
  }
  return out;
}

/** The editor's starting text for a page that still uses the typed default. */
export const serializeSections = (sections: readonly LegalSection[]) => sections.map((s) => `## ${s.heading}\n\n${s.paragraphs.join("\n\n")}`).join("\n\n");

/** About-page story paragraphs. */
export const parseParagraphs = (body: string) => paragraphs(normaliseBody(body)).map((p) => p.replace(/\n/g, " "));
