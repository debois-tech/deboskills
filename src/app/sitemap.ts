import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";
import { getPublishedCertifications, getPublishedEvents, getPublishedInternships, getPublishedPrograms } from "@/lib/data/public";
import { getNoindexPaths } from "@/lib/data/seo";
import { SEO_PATHS } from "@/lib/site-lists";

export const revalidate = 3600;

const PATHS = SEO_PATHS.map((p) => p.path);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [programs, certifications, internships, events, noindex] = await Promise.all([getPublishedPrograms(), getPublishedCertifications(), getPublishedInternships(), getPublishedEvents(), getNoindexPaths()]);
  return [
    ...PATHS.filter((p) => !noindex.has(p)).map((p) => ({ url: `${SITE.url}${p}` })),
    ...programs.map((p) => ({ url: `${SITE.url}/programs/${p.slug}` })),
    ...certifications.map((c) => ({ url: `${SITE.url}/certifications/${c.slug}` })),
    ...internships.map((i) => ({ url: `${SITE.url}/internships/${i.slug}` })),
    ...events.map((e) => ({ url: `${SITE.url}/events/${e.slug}` })),
  ];
}
