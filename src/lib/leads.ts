import { INTENTS, type Intent } from "@/content/site";
import { asObject, contactErrors, emptyUtm, parseUtm, s, t, type Utm } from "@/lib/submissions/fields";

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
  utm: Utm;
};
export type FieldErrors = Partial<Record<"intent" | "name" | "email" | "phone" | "organization" | "program" | "certification" | "batch" | "education" | "message" | "consent", string>>;

export const LIMITS = { name: 100, email: 254, organization: 120, education: 120, message: 2000, program: 80, source: 200 } as const;

export const emptyLead = (intent: Intent = "enquiry", program = "", certification = ""): LeadInput => ({
  intent, name: "", email: "", phone: "", organization: "", program, certification, batch: "", education: "", message: "", consent: false, website: "",
  source: "", utm: emptyUtm(),
});

export function validateLead(v: LeadInput): FieldErrors {
  const e: FieldErrors = {};
  if (!INTENTS.some((i) => i.value === v.intent)) e.intent = "Choose what your enquiry is about.";
  Object.assign(e, contactErrors(v, LIMITS)); // after intent: the error summary lists errors in this order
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

/** Coerce unknown JSON into the typed shape (server side). Unknown fields are dropped; long values are truncated, never trusted. */
export function parseLead(raw: unknown): LeadInput | null {
  const o = asObject(raw);
  if (!o) return null;
  return {
    intent: s(o, "intent", 20) as Intent,
    name: t(o, "name"), email: t(o, "email"), phone: t(o, "phone"), organization: t(o, "organization"), program: t(o, "program"),
    certification: s(o, "certification", LIMITS.program),
    batch: s(o, "batch", 40),
    education: s(o, "education", LIMITS.education),
    message: t(o, "message"),
    consent: o.consent === true,
    website: s(o, "website", 200),
    source: s(o, "source", LIMITS.source),
    utm: parseUtm(o.utm),
  };
}
