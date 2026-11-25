import "server-only";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { refreshPublic } from "@/lib/admin/action-kit";
import type { Admin } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { serverClient } from "@/lib/supabase/server";

type SettingRow = { key: string; value: Record<string, unknown>; image_path?: string };

/**
 * Save site_settings rows (contact, social, branding, integrations) in ONE upsert call, so either every row changes or none does.
 * Then the activity log, a refresh of the public pages and a redirect back with ?saved=1. Row Level Security lets only a Super Admin write.
 */
export async function saveSettingRows(admin: Admin, entity: "settings" | "integrations", rows: SettingRow[], path: string): Promise<EntityState> {
  const { error } = await (await serverClient()).from("site_settings").upsert(rows.map((r) => ({ image_path: "", ...r })), { onConflict: "key" });
  if (error) {
    if (error.code === "42501") return { error: "You do not have permission to change the site settings." };
    if (error.code === "23514") return { error: "The database refused one of the values. Check the fields and save again." };
    return { error: `The settings could not be saved: ${error.message}` };
  }
  await logActivity(admin, `${entity}.update`, entity, "", rows.map((r) => r.key).join(", "));
  refreshPublic();
  redirect(`${path}?saved=1`);
}
