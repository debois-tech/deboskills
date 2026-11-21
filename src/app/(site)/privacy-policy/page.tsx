import { LegalPage } from "@/components/LegalPage";
import { PRIVACY } from "@/content/pages";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Privacy notice", "How DeboSkills collects and uses the details you share through this website.", "/privacy-policy");

export default function PrivacyPage() {
  return <LegalPage title="Privacy notice." lead="What we collect through this website, why, and the choices you have." sections={PRIVACY} />;
}
