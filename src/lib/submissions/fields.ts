/**
 * Field rules shared by every public form (enquiry, application, internship application, event registration).
 * No server-only code in here: the browser forms use the same checks for inline errors, and the server's answer is the authoritative one.
 */

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,19}$/;

/** True for an address the forms would accept (also used to check the notification recipients in /admin/forms). */
export const isEmail = (v: string) => EMAIL_RE.test(v.trim());

export type Utm = { source: string; medium: string; campaign: string; term: string; content: string };
export const emptyUtm = (): Utm => ({ source: "", medium: "", campaign: "", term: "", content: "" });
const UTM_MAX = 120;

/**
 * The duplicate-lead key: the last 10 digits of the phone number, so "+91 98765 43210", "09876543210" and "9876543210" are one person.
 * Shorter numbers keep all their digits. (Assumes 10-digit national numbers, which holds for India; revisit before taking international leads.)
 */
export function normalisePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.length > 10 ? d.slice(-10) : d;
}

type Obj = Record<string, unknown>;

/** The value as a plain object, or null (arrays and primitives are not objects here). */
export const asObject = (raw: unknown): Obj | null => (raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Obj) : null);

/** A trimmed, length-capped string field ("" when missing or not a string). */
export const s = (o: Obj, k: string, max: number) => (typeof o[k] === "string" ? (o[k] as string).trim().slice(0, max) : "");

/** A trimmed string field with no cap: validation reports "too long" to the visitor instead of silently cutting the text. */
export const t = (o: Obj, k: string) => (typeof o[k] === "string" ? (o[k] as string).trim() : "");

/** The five campaign tags, each capped. */
export function parseUtm(raw: unknown): Utm {
  const u = asObject(raw) ?? {};
  return { source: s(u, "source", UTM_MAX), medium: s(u, "medium", UTM_MAX), campaign: s(u, "campaign", UTM_MAX), term: s(u, "term", UTM_MAX), content: s(u, "content", UTM_MAX) };
}

/** Name, email and phone: the three checks every form makes, with the same wording everywhere. */
export function contactErrors(v: { name: string; email: string; phone: string }, limits: { name: number; email: number }) {
  const e: { name?: string; email?: string; phone?: string } = {};
  if (!v.name.trim()) e.name = "Enter your name.";
  else if (v.name.length > limits.name) e.name = `Keep your name under ${limits.name} characters.`;
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (v.email.length > limits.email || !EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address, like name@example.com.";
  if (!v.phone.trim()) e.phone = "Enter a phone number we can reach you on.";
  else if (!PHONE_RE.test(v.phone.trim()) || normalisePhone(v.phone).length < 10) e.phone = "Enter a valid phone number with at least 10 digits.";
  return e;
}
