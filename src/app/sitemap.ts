import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";
import { getPublishedCertifications, getPublishedEvents, getPublishedPrograms } from "@/lib/data/public";
import { getNoindexPaths } from "@/lib/data/seo";
import { SITEMAP_PATHS } from "@/lib/site-lists";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [programs, certifications, events, noindex] = await Promise.all([getPublishedPrograms(), getPublishedCertifications(), getPublishedEvents(), getNoindexPaths()]);
  return [
    ...SITEMAP_PATHS.filter((p) => !noindex.has(p)).map((p) => ({ url: `${SITE.url}${p}` })),
    ...programs.map((p) => ({ url: `${SITE.url}/programs/${p.slug}` })),
    ...certifications.map((c) => ({ url: `${SITE.url}/certifications/${c.slug}` })),
    ...events.map((e) => ({ url: `${SITE.url}/events/${e.slug}` })),
  ];
}
