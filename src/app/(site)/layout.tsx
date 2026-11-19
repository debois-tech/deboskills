import { AnalyticsBridge } from "@/components/AnalyticsBridge";
import { SampleBanner } from "@/components/SampleBanner";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { SITE, whatsappHref } from "@/content/site";

// Public pages are cached and refreshed every minute; saving a program in the admin also revalidates them straight away.
export const revalidate = 60;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SampleBanner />
      <ScrollProgress />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <WhatsAppButton href={whatsappHref(`Hi, I'd like to know more about the programs at ${SITE.name}.`)} />
      <AnalyticsBridge gaId={SITE.gaId} />
    </>
  );
}
