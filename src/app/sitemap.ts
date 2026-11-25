import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";
import { getPublishedCertifications, getPublishedPrograms } from "@/lib/data/public";

export const revalidate = 3600;

const PATHS = ["/", "/programs", "/certifications", "/about", "/faqs", "/contact", "/apply", "/privacy-policy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [programs, certifications] = await Promise.all([getPublishedPrograms(), getPublishedCertifications()]);
  return [
    ...PATHS.map((p) => ({ url: `${SITE.url}${p}` })),
    ...programs.map((p) => ({ url: `${SITE.url}/programs/${p.slug}` })),
    ...certifications.map((c) => ({ url: `${SITE.url}/certifications/${c.slug}` })),
  ];
}
