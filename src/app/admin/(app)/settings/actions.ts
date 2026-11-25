"use server";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { missingMedia } from "@/lib/admin/media-query";
import { saveSettingRows } from "@/lib/admin/settings-save";
import { FORM_FIX, parseSettingsForm } from "@/lib/site-settings";

export type SettingsState = EntityState;

export async function saveSettings(_prev: SettingsState, fd: FormData): Promise<SettingsState> {
  const admin = await requireRole(ACCESS.settings);
  const { value: v, errors } = parseSettingsForm(fd);
  if (Object.keys(errors).length) return { error: FORM_FIX, errors };
  const bad = await missingMedia([v.logo]);
  if (bad) return { error: bad, errors: { logo: bad } };
  return saveSettingRows(admin, "settings", [
    { key: "contact", value: { email: v.email, phone: v.phone, address: v.address } },
    { key: "social", value: { items: v.social } },
    { key: "branding", value: { tagline: v.tagline }, image_path: v.logo },
  ], "/admin/settings");
}
