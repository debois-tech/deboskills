import { HomeView } from "@/components/HomeSections";
import { SITE } from "@/content/site";
import { getHomeBundle, getLiveHomepage } from "@/lib/data/homepage";
import { getSiteSettings } from "@/lib/data/site";
import { seoMeta } from "@/lib/seo";

export async function generateMetadata() { return seoMeta(`${SITE.name}: ${(await getSiteSettings()).tagline}`, SITE.description, "/"); }

/** The homepage is the live homepage config (admin: /admin/homepage) over the typed defaults, rendered by the same HomeView the admin preview uses. */
export default async function HomePage() {
  const [sections, bundle] = await Promise.all([getLiveHomepage(), getHomeBundle()]);
  return <HomeView sections={sections} bundle={bundle} />;
}
