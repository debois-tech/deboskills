import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";
import { getPublishedPrograms } from "@/lib/data/public";

export const revalidate = 3600;

const PATHS = ["/", "/programs", "/about", "/faqs", "/contact", "/apply", "/privacy-policy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const programs = await getPublishedPrograms();
  return [...PATHS.map((p) => ({ url: `${SITE.url}${p}` })), ...programs.map((p) => ({ url: `${SITE.url}/programs/${p.slug}` }))];
}
