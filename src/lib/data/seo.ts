import "server-only";
import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import { SAMPLE, supabaseConfigured } from "./mode";

export type SeoOverride = { path: string; title: string; description: string; ogImagePath: string; noindex: boolean };

/** The override for one fixed page, or null. Read through the anonymous client; an error is logged and treated as "no override". */
export const getSeoOverride = cache(async (path: string): Promise<SeoOverride | null> => {
  if (SAMPLE || !supabaseConfigured()) return null;
  const { data, error } = await publicClient().from("seo_overrides").select("*").eq("path", path).maybeSingle();
  if (error) { console.error("getSeoOverride", error.message); return null; }
  return data ? { path: data.path, title: data.title ?? "", description: data.description ?? "", ogImagePath: data.og_image_path ?? "", noindex: data.noindex === true } : null;
});

/** Fixed paths the team marked "noindex" in /admin/seo, so the sitemap does not advertise pages that ask not to be indexed. */
export async function getNoindexPaths(): Promise<Set<string>> {
  if (SAMPLE || !supabaseConfigured()) return new Set();
  const { data, error } = await publicClient().from("seo_overrides").select("path").eq("noindex", true);
  if (error) { console.error("getNoindexPaths", error.message); return new Set(); }
  return new Set((data ?? []).map((r) => String(r.path)));
}
