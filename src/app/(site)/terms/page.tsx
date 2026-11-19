import { LegalPage } from "@/components/LegalPage";
import { TERMS } from "@/content/pages";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Terms", "The terms for using the DeboSkills website and enquiring about its programs.", "/terms");

export default function TermsPage() {
  return <LegalPage title="Terms." lead="The basics of using this website and enquiring about our programs." sections={TERMS} />;
}
