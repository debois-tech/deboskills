"use server";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { saveSettingRows } from "@/lib/admin/settings-save";
import { FORM_FIX, parseIntegrationsForm } from "@/lib/site-settings";

export type IntegrationsState = EntityState;

/** Only non-secret identifiers are stored here (the table is readable by everyone). API keys stay in environment variables. */
export async function saveIntegrations(_prev: IntegrationsState, fd: FormData): Promise<IntegrationsState> {
  const admin = await requireRole(ACCESS.integrations);
  const { value: v, errors } = parseIntegrationsForm(fd);
  if (Object.keys(errors).length) return { error: FORM_FIX, errors };
  return saveSettingRows(admin, "integrations", [{ key: "integrations", value: { gaId: v.gaId, whatsappNumber: v.whatsappNumber, whatsappMessage: v.whatsappMessage, whatsappEnabled: v.whatsappEnabled } }], "/admin/integrations");
}
