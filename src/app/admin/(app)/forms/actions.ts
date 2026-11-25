"use server";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { parseFormSettings } from "@/lib/admin/site-content-forms";
import { serverClient } from "@/lib/supabase/server";

export type FormSettingsState = EntityState;

/** Save one form's switch, confirmation text and recipients. Takes effect on the next submission (the server reads it each time). */
export async function saveFormSettings(_prev: FormSettingsState, fd: FormData): Promise<FormSettingsState> {
  const admin = await requireRole(ACCESS.forms);
  const { value: v, errors } = parseFormSettings(fd);
  if (!v) return { error: errors.formKey };
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };
  const { error } = await (await serverClient()).from("form_settings").upsert(
    { form_key: v.formKey, is_enabled: v.isEnabled, confirmation_message: v.confirmationMessage, notify_emails: v.notifyEmails },
    { onConflict: "form_key" },
  );
  if (error) return { error: error.code === "42501" ? "Only a Super Admin can change form settings." : `The settings could not be saved: ${error.message}` };
  await logActivity(admin, "forms.update", "form", v.formKey, `${v.isEnabled ? "on" : "off"}, ${v.notifyEmails.length} recipient${v.notifyEmails.length === 1 ? "" : "s"}`);
  redirect(`/admin/forms?saved=${v.formKey}#form-${v.formKey}`);
}
