"use server";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { refreshPublic, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { pageKind, parsePageForm } from "@/lib/admin/site-content-forms";
import { serverClient } from "@/lib/supabase/server";

export type PageState = EntityState;

export async function savePage(_prev: PageState, fd: FormData): Promise<PageState> {
  const admin = await requireRole(ACCESS.pages);
  const { value: v, errors } = parsePageForm(fd);
  if (!v) return { error: errors.slug };
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };
  const { error } = await (await serverClient()).from("pages").upsert({ slug: v.slug, title: v.title, lead: v.lead, body: v.body, reviewed: v.reviewed }, { onConflict: "slug" });
  if (error) return { error: error.code === "42501" ? "You do not have permission to edit pages." : `The page could not be saved: ${error.message}` };
  await logActivity(admin, "page.update", "page", v.slug, v.title);
  refreshPublic();
  redirect(`/admin/pages/${v.slug}?saved=1`);
}

/** Back to the standard text: the saved row is removed and the typed default shows again. */
export async function resetPage(fd: FormData) {
  const admin = await requireRole(ACCESS.pages);
  const kind = pageKind(str(fd, "id", 40));
  if (!kind) redirect("/admin/pages");
  const { error } = await (await serverClient()).from("pages").delete().eq("slug", kind.slug);
  if (error) redirect(`/admin/pages/${kind.slug}?error=${encodeURIComponent("The standard text could not be restored.")}`);
  await logActivity(admin, "page.reset", "page", kind.slug, kind.label);
  refreshPublic();
  redirect(`/admin/pages/${kind.slug}?saved=1`);
}
