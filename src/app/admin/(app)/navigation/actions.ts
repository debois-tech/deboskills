"use server";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { refreshPublic } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { FORM_FIX, parseNavForm } from "@/lib/site-settings";
import { serverClient } from "@/lib/supabase/server";

export type NavigationState = EntityState;

/** Save one menu area (the header or the footer) with ONE call to save_nav_items: the whole list is replaced or nothing changes. */
export async function saveNavigation(_prev: NavigationState, fd: FormData): Promise<NavigationState> {
  const admin = await requireRole(ACCESS.navigation);
  const area = fd.get("area");
  if (area !== "header" && area !== "footer") return { error: "That menu could not be found." };
  const { items, errors } = parseNavForm(fd, area);
  if (Object.keys(errors).length) return { error: FORM_FIX, errors };
  const saved = await (await serverClient()).rpc("save_nav_items", { p: { area, items } });
  if (saved.error) {
    if (saved.error.code === "42501") return { error: "You do not have permission to change the menus." };
    if (saved.error.code === "23514") return { error: "The database refused a link. Use a site path starting with / or a full web address starting with https://." };
    return { error: `The menu could not be saved: ${saved.error.message}` };
  }
  await logActivity(admin, "navigation.update", "navigation", area, `${items.length} ${area} items`);
  refreshPublic();
  redirect(`/admin/navigation?saved=${area}`);
}
