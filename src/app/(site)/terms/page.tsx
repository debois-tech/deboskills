import { LegalPage } from "@/components/LegalPage";
import { LEGAL_REVIEWED, TERMS } from "@/content/pages";
import { getPage } from "@/lib/data/pages";
import { parseSections } from "@/lib/page-body";
import { PAGE_DEFAULTS } from "@/lib/page-defaults";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Terms", "The terms for using the DeboSkills website and enquiring about its programs.", "/terms"); }

/** The team's text from /admin/pages when it has saved some; the typed default otherwise (with its draft notice until reviewed). */
export default async function TermsPage() {
  const page = await getPage("terms");
  const d = PAGE_DEFAULTS.terms;
  return <LegalPage title={page?.title || d.title} lead={page?.lead || d.lead} sections={page?.body.trim() ? parseSections(page.body) : TERMS} reviewed={page ? page.reviewed : LEGAL_REVIEWED} />;
}
