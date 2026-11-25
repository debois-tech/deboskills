import { INTENTS, type Intent } from "@/content/site";

/** Shared by the browser (inline errors) and the server (authoritative). */
export type LeadInput = {
  intent: Intent;
  name: string;
  email: string;
  phone: string;
  organization: string;
  /** program slug, or "" when the visitor has no preference */
  program: string;
  /** certification slug, or "" */
  certification: string;
  /** applications only: the preferred batch id and the applicant's education (the college goes in `organization`) */
  batch: string;
  education: string;
  message: string;
  consent: boolean;
  /** honeypot: real visitors never fill this */
  website: string;
  /** where the form was opened and campaign tags, captured client-side; stored as given after trimming */
  source: string;
  utm: { source: string; medium: string; campaign: string; term: string; content: string };
};
export type FieldErrors = Partial<Record<"intent" | "name" | "email" | "phone" | "organization" | "program" | "certification" | "batch" | "education" | "message" | "consent", string>>;

export const LIMITS = { name: 100, email: 254, organization: 120, education: 120, message: 2000, program: 80, source: 200, utm: 120 } as const;
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,19}$/;

export const emptyLead = (intent: Intent = "enquiry", program = "", certification = ""): LeadInput => ({
  intent, name: "", email: "", phone: "", organization: "", program, certification, batch: "", education: "", message: "", consent: false, website: "",
  source: "", utm: { source: "", medium: "", campaign: "", term: "", content: "" },
});

export function validateLead(v: LeadInput): FieldErrors {
  const e: FieldErrors = {};
  if (!INTENTS.some((i) => i.value === v.intent)) e.intent = "Choose what your enquiry is about.";
  if (!v.name.trim()) e.name = "Enter your name.";
  else if (v.name.length > LIMITS.name) e.name = `Keep your name under ${LIMITS.name} characters.`;
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (v.email.length > LIMITS.email || !EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address, like name@example.com.";
  if (!v.phone.trim()) e.phone = "Enter a phone number we can reach you on.";
  else if (!PHONE_RE.test(v.phone.trim()) || normalisePhone(v.phone).length < 10) e.phone = "Enter a valid phone number with at least 10 digits.";
  if (v.organization.length > LIMITS.organization) e.organization = `Keep this under ${LIMITS.organization} characters.`;
  if (v.intent === "institution" && !v.organization.trim()) e.organization = "Enter your institution or company name.";
  if (v.program.length > LIMITS.program) e.program = "Choose a program from the list.";
  if (v.certification.length > LIMITS.program) e.certification = "Choose a certification from the list.";
  if (v.batch.length > 40) e.batch = "Choose a batch from the list.";
  if (v.education.length > LIMITS.education) e.education = `Keep this under ${LIMITS.education} characters.`;
  if (v.message.length > LIMITS.message) e.message = `Keep your message under ${LIMITS.message} characters.`;
  if (!v.consent) e.consent = "Please confirm that we may contact you about your enquiry.";
  return e;
}

/**
 * The duplicate-lead key: the last 10 digits of the phone number, so "+91 98765 43210", "09876543210" and "9876543210" are one person.
 * Shorter numbers keep all their digits. (Assumes 10-digit national numbers, which holds for India; revisit before taking international leads.)
 */
export function normalisePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.length > 10 ? d.slice(-10) : d;
}

const s = (o: Record<string, unknown>, k: string, max: number) => (typeof o[k] === "string" ? (o[k] as string).trim().slice(0, max) : "");

/** Coerce unknown JSON into the typed shape (server side). Unknown fields are dropped; long values are truncated, never trusted. */
export function parseLead(raw: unknown): LeadInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const utmRaw = o.utm && typeof o.utm === "object" && !Array.isArray(o.utm) ? (o.utm as Record<string, unknown>) : {};
  return {
    intent: s(o, "intent", 20) as Intent,
    name: typeof o.name === "string" ? o.name.trim() : "",
    email: typeof o.email === "string" ? o.email.trim() : "",
    phone: typeof o.phone === "string" ? o.phone.trim() : "",
    organization: typeof o.organization === "string" ? o.organization.trim() : "",
    program: typeof o.program === "string" ? o.program.trim() : "",
    certification: s(o, "certification", LIMITS.program),
    batch: s(o, "batch", 40),
    education: s(o, "education", LIMITS.education),
    message: typeof o.message === "string" ? o.message.trim() : "",
    consent: o.consent === true,
    website: s(o, "website", 200),
    source: s(o, "source", LIMITS.source),
    utm: {
      source: s(utmRaw, "source", LIMITS.utm), medium: s(utmRaw, "medium", LIMITS.utm), campaign: s(utmRaw, "campaign", LIMITS.utm),
      term: s(utmRaw, "term", LIMITS.utm), content: s(utmRaw, "content", LIMITS.utm),
    },
  };
}
