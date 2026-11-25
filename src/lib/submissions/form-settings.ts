import "server-only";
import type { FormKey } from "@/lib/site-lists";
import { serviceClient } from "./service";

export type FormSettings = { enabled: boolean; confirmation: string; emails: string[] };
const DEFAULTS: FormSettings = { enabled: true, confirmation: "", emails: [] };

/**
 * What /admin/forms set for one public form. Read with the service key because the table (it holds the team's email addresses) has no public access.
 * A form with no row is on, with the built-in confirmation and the env recipients. A read error also falls back to those defaults:
 * a database hiccup must not shut every form.
 */
export async function getFormSettings(key: FormKey): Promise<FormSettings> {
  const { data, error } = await serviceClient().from("form_settings").select("is_enabled, confirmation_message, notify_emails").eq("form_key", key).maybeSingle();
  if (error) { console.error("getFormSettings", error.message); return DEFAULTS; }
  if (!data) return DEFAULTS;
  return {
    enabled: data.is_enabled !== false,
    confirmation: typeof data.confirmation_message === "string" ? data.confirmation_message : "",
    emails: Array.isArray(data.notify_emails) ? data.notify_emails.filter((e: unknown): e is string => typeof e === "string") : [],
  };
}
