import { asObject, contactErrors, emptyUtm, parseUtm, s, t, type Utm } from "@/lib/submissions/fields";
import { httpUrl } from "@/lib/url";

/** The internship application form: shared by the browser (inline errors) and the server (authoritative). */
export type InternshipApplicationInput = {
  internship: string; // slug
  name: string; email: string; phone: string; college: string; education: string; skills: string;
  /** object name of the uploaded PDF in the private resumes bucket: uploads/<uuid>.pdf */
  resume: string;
  linkedin: string; github: string; message: string; consent: boolean;
  /** honeypot: real visitors never fill this */
  website: string;
  source: string;
  utm: Utm;
};
export type InternshipFieldErrors = Partial<Record<"name" | "email" | "phone" | "college" | "education" | "skills" | "resume" | "linkedin" | "github" | "message" | "consent", string>>;

export const INTERNSHIP_LIMITS = { name: 100, email: 254, college: 120, education: 120, skills: 500, url: 300, message: 2000, source: 200 } as const;
/** Resume rules, shared by the form (checked before upload) and the bucket (enforced again by Supabase). */
export const RESUME_MAX_BYTES = 4 * 1024 * 1024;
export const RESUME_PATH = /^uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

export const emptyInternshipApplication = (internship = ""): InternshipApplicationInput => ({
  internship, name: "", email: "", phone: "", college: "", education: "", skills: "", resume: "", linkedin: "", github: "", message: "", consent: false, website: "",
  source: "", utm: emptyUtm(),
});

export function validateInternshipApplication(v: InternshipApplicationInput): InternshipFieldErrors {
  const e: InternshipFieldErrors = contactErrors(v, INTERNSHIP_LIMITS);
  if (!v.college.trim()) e.college = "Enter your college or university."; else if (v.college.length > INTERNSHIP_LIMITS.college) e.college = `Keep this under ${INTERNSHIP_LIMITS.college} characters.`;
  if (v.education.length > INTERNSHIP_LIMITS.education) e.education = `Keep this under ${INTERNSHIP_LIMITS.education} characters.`;
  if (v.skills.length > INTERNSHIP_LIMITS.skills) e.skills = `Keep this under ${INTERNSHIP_LIMITS.skills} characters.`;
  if (!RESUME_PATH.test(v.resume)) e.resume = "Upload your resume as a PDF.";
  for (const k of ["linkedin", "github"] as const) {
    if (v[k].length > INTERNSHIP_LIMITS.url) e[k] = `Keep this under ${INTERNSHIP_LIMITS.url} characters.`;
    else if (httpUrl(v[k].trim()) === null) e[k] = "Enter a full web address starting with https://.";
  }
  if (v.message.length > INTERNSHIP_LIMITS.message) e.message = `Keep your message under ${INTERNSHIP_LIMITS.message} characters.`;
  if (!v.consent) e.consent = "Please confirm that we may contact you about your application.";
  return e;
}

/** Untrusted JSON to the typed shape (server side). Unknown fields are dropped; long values are truncated, never trusted. */
export function parseInternshipApplication(raw: unknown): InternshipApplicationInput | null {
  const o = asObject(raw);
  if (!o) return null;
  return {
    internship: s(o, "internship", 80), name: t(o, "name"), email: t(o, "email"), phone: t(o, "phone"), college: t(o, "college"), education: t(o, "education"),
    skills: t(o, "skills"), resume: s(o, "resume", 80), linkedin: t(o, "linkedin"), github: t(o, "github"), message: t(o, "message"), consent: o.consent === true,
    website: s(o, "website", 200), source: s(o, "source", INTERNSHIP_LIMITS.source), utm: parseUtm(o.utm),
  };
}
