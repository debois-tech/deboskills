import type { MetadataRoute } from "next";
import { SITE } from "@/content/site";
import { getPublishedCertifications, getPublishedEvents, getPublishedInternships, getPublishedPrograms } from "@/lib/data/public";

export const revalidate = 3600;

const PATHS = ["/", "/programs", "/certifications", "/internships", "/events", "/stories", "/projects", "/mentors", "/about", "/faqs", "/contact", "/apply", "/privacy-policy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [programs, certifications, internships, events] = await Promise.all([getPublishedPrograms(), getPublishedCertifications(), getPublishedInternships(), getPublishedEvents()]);
  return [
    ...PATHS.map((p) => ({ url: `${SITE.url}${p}` })),
    ...programs.map((p) => ({ url: `${SITE.url}/programs/${p.slug}` })),
    ...certifications.map((c) => ({ url: `${SITE.url}/certifications/${c.slug}` })),
    ...internships.map((i) => ({ url: `${SITE.url}/internships/${i.slug}` })),
    ...events.map((e) => ({ url: `${SITE.url}/events/${e.slug}` })),
  ];
}
