import "server-only";
import type { Metadata } from "next";
import { SITE } from "@/content/site";
import { mediaUrl } from "@/lib/admin/media";
import { getSeoOverride } from "@/lib/data/seo";

export function pageMeta(title: string, description: string, path: string): Metadata {
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { title: `${title} | ${SITE.name}`, description, url: path },
  };
}

/**
 * Metadata for a fixed page: the team's override from /admin/seo wins field by field, the page's own text is the fallback.
 * "noindex" tells search engines to skip the page; a sharing image comes from the media library.
 */
export async function seoMeta(title: string, description: string, path: string): Promise<Metadata> {
  const o = await getSeoOverride(path);
  const base = pageMeta(o?.title || title, o?.description || description, path);
  const img = o?.ogImagePath ? mediaUrl(o.ogImagePath) : "";
  return {
    ...base,
    // The home page's title is the whole brand line, not "x | DeboSkills".
    ...(path === "/" ? { title: { absolute: o?.title || title }, openGraph: { type: "website", siteName: SITE.name, locale: "en_IN", title: o?.title || title, description: o?.description || description, url: path } } : {}),
    ...(img ? { openGraph: { ...(path === "/" ? undefined : base.openGraph), ...(path === "/" ? { type: "website" as const, siteName: SITE.name, locale: "en_IN", title: o?.title || title, description: o?.description || description, url: path } : {}), images: [img] } } : {}),
    ...(o?.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
