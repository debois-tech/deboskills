import { LegalPage } from "@/components/LegalPage";
import { LEGAL_REVIEWED, PRIVACY } from "@/content/pages";
import { getPage } from "@/lib/data/pages";
import { parseSections } from "@/lib/page-body";
import { PAGE_DEFAULTS } from "@/lib/page-defaults";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Privacy notice", "How DeboSkills collects and uses the details you share through this website.", "/privacy-policy"); }

/** The team's text from /admin/pages when it has saved some; the typed default otherwise (with its draft notice until reviewed). */
export default async function PrivacyPage() {
  const page = await getPage("privacy-policy");
  const d = PAGE_DEFAULTS["privacy-policy"];
  return <LegalPage title={page?.title || d.title} lead={page?.lead || d.lead} sections={page?.body.trim() ? parseSections(page.body) : PRIVACY} reviewed={page ? page.reviewed : LEGAL_REVIEWED} />;
}
