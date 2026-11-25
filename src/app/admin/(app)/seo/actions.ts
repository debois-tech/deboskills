"use server";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { refreshPublic } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { missingMedia } from "@/lib/admin/media-query";
import { parseSeoForm, SEO_PATHS } from "@/lib/admin/site-content-forms";
import { serverClient } from "@/lib/supabase/server";

export type SeoState = EntityState;

/** Save the override for one page. With nothing filled in the saved row is removed, so the page's own text is used again. */
export async function saveSeo(_prev: SeoState, fd: FormData): Promise<SeoState> {
  const admin = await requireRole(ACCESS.seo);
  const { value: v, errors } = parseSeoForm(fd);
  if (!v) return { error: errors.path };
  const bad = await missingMedia([v.ogImage]);
  if (bad) return { error: bad, errors: { ogImage: bad } };

  const supabase = await serverClient();
  const empty = !v.title && !v.description && !v.ogImage && !v.noindex;
  const { error } = empty
    ? await supabase.from("seo_overrides").delete().eq("path", v.path)
    : await supabase.from("seo_overrides").upsert({ path: v.path, title: v.title, description: v.description, og_image_path: v.ogImage, noindex: v.noindex }, { onConflict: "path" });
  if (error) return { error: error.code === "42501" ? "You do not have permission to change search-engine text." : `The text could not be saved: ${error.message}` };
  await logActivity(admin, "seo.update", "seo", v.path, empty ? "reset to the page's own text" : v.noindex ? "hidden from search engines" : v.title);
  refreshPublic();
  redirect(`/admin/seo/${SEO_PATHS.find((p) => p.path === v.path)?.key}?saved=1`);
}
