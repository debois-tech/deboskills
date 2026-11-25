import { normalisePhone } from "@/lib/leads";

/** The event registration form: shared by the browser (inline errors) and the server (authoritative). */
export type EventRegistrationInput = {
  event: string; // slug
  name: string; email: string; phone: string; organization: string; consent: boolean;
  /** honeypot: real visitors never fill this */
  website: string;
  source: string;
  utm: { source: string; medium: string; campaign: string; term: string; content: string };
};
export type EventFieldErrors = Partial<Record<"name" | "email" | "phone" | "organization" | "consent", string>>;

export const EVENT_LIMITS = { name: 100, email: 254, organization: 120, source: 200, utm: 120 } as const;
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,19}$/;

export const emptyEventRegistration = (event = ""): EventRegistrationInput => ({
  event, name: "", email: "", phone: "", organization: "", consent: false, website: "", source: "", utm: { source: "", medium: "", campaign: "", term: "", content: "" },
});

export function validateEventRegistration(v: EventRegistrationInput): EventFieldErrors {
  const e: EventFieldErrors = {};
  if (!v.name.trim()) e.name = "Enter your name."; else if (v.name.length > EVENT_LIMITS.name) e.name = `Keep your name under ${EVENT_LIMITS.name} characters.`;
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (v.email.length > EVENT_LIMITS.email || !EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address, like name@example.com.";
  if (!v.phone.trim()) e.phone = "Enter a phone number we can reach you on.";
  else if (!PHONE_RE.test(v.phone.trim()) || normalisePhone(v.phone).length < 10) e.phone = "Enter a valid phone number with at least 10 digits.";
  if (v.organization.length > EVENT_LIMITS.organization) e.organization = `Keep this under ${EVENT_LIMITS.organization} characters.`;
  if (!v.consent) e.consent = "Please confirm that we may contact you about this event.";
  return e;
}

const s = (o: Record<string, unknown>, k: string, max: number) => (typeof o[k] === "string" ? (o[k] as string).trim().slice(0, max) : "");

/** Untrusted JSON to the typed shape (server side). Unknown fields are dropped; long values are truncated, never trusted. */
export function parseEventRegistration(raw: unknown): EventRegistrationInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const u = o.utm && typeof o.utm === "object" && !Array.isArray(o.utm) ? (o.utm as Record<string, unknown>) : {};
  const L = EVENT_LIMITS;
  return {
    event: s(o, "event", 80), name: typeof o.name === "string" ? o.name.trim() : "", email: typeof o.email === "string" ? o.email.trim() : "", phone: typeof o.phone === "string" ? o.phone.trim() : "",
    organization: typeof o.organization === "string" ? o.organization.trim() : "", consent: o.consent === true, website: s(o, "website", 200), source: s(o, "source", L.source),
    utm: { source: s(u, "source", L.utm), medium: s(u, "medium", L.utm), campaign: s(u, "campaign", L.utm), term: s(u, "term", L.utm), content: s(u, "content", L.utm) },
  };
}
