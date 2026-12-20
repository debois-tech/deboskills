import { AnalyticsBridge } from "@/components/AnalyticsBridge";
import { SampleBanner } from "@/components/SampleBanner";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { TalkPopup } from "@/components/TalkPopup";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { mediaUrl } from "@/lib/admin/media";
import { getHeaderNav, getSiteSettings, waLink } from "@/lib/data/site";

// Public pages are cached and refreshed every minute; saving a program in the admin also revalidates them straight away.
export const revalidate = 60;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, nav] = await Promise.all([getSiteSettings(), getHeaderNav()]);
  return (
    <>
      <SampleBanner />
      <ScrollProgress />
      <SiteHeader items={nav.items} cta={nav.cta} logoSrc={mediaUrl(settings.logoPath)} />
      <main id="main">{children}</main>
      <SiteFooter />
      <WhatsAppButton href={settings.whatsappEnabled ? waLink(settings.whatsappNumber, settings.whatsappMessage) : ""} />
      <TalkPopup />
      <AnalyticsBridge gaId={settings.gaId} />
    </>
  );
}
