import { FORM_KEYS, SEO_PATHS, type FormKey } from "@/lib/site-lists";
import { isEmail } from "@/lib/submissions/fields";
import { normaliseBody } from "@/lib/page-body";
import { checked, text, type ProgramErrors } from "./program-form";

/** Parsing for the Stage 4 admin forms: pages, SEO overrides and form settings. Pure, so it is unit tested. */

// ---------- pages ----------
export const PAGE_KINDS = [
  { slug: "about", label: "About", legal: false, path: "/about" },
  { slug: "privacy-policy", label: "Privacy Policy", legal: true, path: "/privacy-policy" },
  { slug: "terms", label: "Terms", legal: true, path: "/terms" },
] as const;
export type PageSlug = (typeof PAGE_KINDS)[number]["slug"];
export const pageKind = (slug: string) => PAGE_KINDS.find((p) => p.slug === slug);

export type PageInput = { slug: PageSlug; title: string; lead: string; body: string; reviewed: boolean };

export function parsePageForm(fd: FormData): { value: PageInput | null; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const kind = pageKind(text(fd, "slug", 40));
  if (!kind) return { value: null, errors: { slug: "That page could not be found." } };
  const title = text(fd, "title", 120);
  if (!title) errors.title = "Enter a title.";
  const body = normaliseBody(String(fd.get("body") ?? "")).slice(0, 20000);
  return { errors, value: { slug: kind.slug, title, lead: text(fd, "lead", 400), body, reviewed: kind.legal && checked(fd, "reviewed") } };
}

// ---------- SEO ----------
export { SEO_PATHS, seoPathByKey } from "@/lib/site-lists";

export type SeoInput = { path: string; title: string; description: string; ogImage: string; noindex: boolean };

export function parseSeoForm(fd: FormData): { value: SeoInput | null; errors: ProgramErrors } {
  const known = SEO_PATHS.find((p) => p.path === text(fd, "path", 60));
  if (!known) return { value: null, errors: { path: "That page could not be found." } };
  return {
    errors: {},
    value: { path: known.path, title: text(fd, "title", 70), description: text(fd, "description", 170), ogImage: text(fd, "ogImage", 80), noindex: checked(fd, "noindex") },
  };
}

// ---------- form settings ----------
export { FORM_KEYS, type FormKey } from "@/lib/site-lists";
export const MAX_NOTIFY_EMAILS = 5;

/** One address per line (commas and semicolons also separate). Returns the unique valid addresses and the entries that are not addresses. */
export function parseEmailList(raw: string): { emails: string[]; bad: string[] } {
  const emails: string[] = [], bad: string[] = [];
  for (const part of raw.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean)) {
    if (!isEmail(part) || part.length > 254) bad.push(part);
    else if (!emails.includes(part.toLowerCase())) emails.push(part.toLowerCase());
  }
  return { emails, bad };
}

export type FormSettingInput = { formKey: FormKey; isEnabled: boolean; confirmationMessage: string; notifyEmails: string[] };

export function parseFormSettings(fd: FormData): { value: FormSettingInput | null; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const key = FORM_KEYS.find((k) => k.key === text(fd, "formKey", 20));
  if (!key) return { value: null, errors: { formKey: "That form could not be found." } };
  const { emails, bad } = parseEmailList(String(fd.get("notifyEmails") ?? ""));
  if (bad.length) errors.notifyEmails = `Not an email address: ${bad.slice(0, 3).join(", ")}${bad.length > 3 ? " and more" : ""}.`;
  else if (emails.length > MAX_NOTIFY_EMAILS) errors.notifyEmails = `Use at most ${MAX_NOTIFY_EMAILS} addresses.`;
  return { errors, value: { formKey: key.key, isEnabled: checked(fd, "isEnabled"), confirmationMessage: normaliseBody(String(fd.get("confirmationMessage") ?? "")).slice(0, 500), notifyEmails: emails } };
}
