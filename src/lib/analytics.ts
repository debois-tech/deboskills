"use client";
/**
 * Privacy-safe analytics facade. Only whitelisted, non-personal properties can pass; anything else is dropped,
 * so form contents, emails and phone numbers can never reach a provider. <AnalyticsBridge /> forwards events to GA4 when NEXT_PUBLIC_GA_ID is set.
 */
type Primitive = string | number | boolean;
const ALLOWED = new Set(["cta_id", "program_slug", "destination"]);

export type AnalyticsEvent =
  | "view_program" | "click_apply_now" | "click_enquire_now" | "form_start" | "form_submit" | "whatsapp_click";

export function track(event: AnalyticsEvent, props: Record<string, Primitive | undefined> = {}) {
  if (typeof window === "undefined") return;
  const clean: Record<string, Primitive> = {};
  for (const [k, v] of Object.entries(props)) {
    if (ALLOWED.has(k) && v !== undefined && typeof v !== "object") clean[k] = typeof v === "string" ? v.slice(0, 60) : v;
  }
  window.dispatchEvent(new CustomEvent("deboskills:analytics", { detail: { event, ...clean } }));
}
