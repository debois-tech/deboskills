import { normalisePhone } from "@/lib/leads";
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
  utm: { source: string; medium: string; campaign: string; term: string; content: string };
};
export type InternshipFieldErrors = Partial<Record<"name" | "email" | "phone" | "college" | "education" | "skills" | "resume" | "linkedin" | "github" | "message" | "consent", string>>;

export const INTERNSHIP_LIMITS = { name: 100, email: 254, college: 120, education: 120, skills: 500, url: 300, message: 2000, source: 200, utm: 120 } as const;
/** Resume rules, shared by the form (checked before upload) and the bucket (enforced again by Supabase). */
export const RESUME_MAX_BYTES = 4 * 1024 * 1024;
export const RESUME_PATH = /^uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,19}$/;

export const emptyInternshipApplication = (internship = ""): InternshipApplicationInput => ({
  internship, name: "", email: "", phone: "", college: "", education: "", skills: "", resume: "", linkedin: "", github: "", message: "", consent: false, website: "",
  source: "", utm: { source: "", medium: "", campaign: "", term: "", content: "" },
});

export function validateInternshipApplication(v: InternshipApplicationInput): InternshipFieldErrors {
  const e: InternshipFieldErrors = {};
  if (!v.name.trim()) e.name = "Enter your name."; else if (v.name.length > INTERNSHIP_LIMITS.name) e.name = `Keep your name under ${INTERNSHIP_LIMITS.name} characters.`;
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (v.email.length > INTERNSHIP_LIMITS.email || !EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address, like name@example.com.";
  if (!v.phone.trim()) e.phone = "Enter a phone number we can reach you on.";
  else if (!PHONE_RE.test(v.phone.trim()) || normalisePhone(v.phone).length < 10) e.phone = "Enter a valid phone number with at least 10 digits.";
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

const s = (o: Record<string, unknown>, k: string, max: number) => (typeof o[k] === "string" ? (o[k] as string).trim().slice(0, max) : "");

/** Untrusted JSON to the typed shape (server side). Unknown fields are dropped; long values are truncated, never trusted. */
export function parseInternshipApplication(raw: unknown): InternshipApplicationInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const u = o.utm && typeof o.utm === "object" && !Array.isArray(o.utm) ? (o.utm as Record<string, unknown>) : {};
  const L = INTERNSHIP_LIMITS;
  return {
    internship: s(o, "internship", 80), name: typeof o.name === "string" ? o.name.trim() : "", email: typeof o.email === "string" ? o.email.trim() : "",
    phone: typeof o.phone === "string" ? o.phone.trim() : "", college: typeof o.college === "string" ? o.college.trim() : "", education: typeof o.education === "string" ? o.education.trim() : "",
    skills: typeof o.skills === "string" ? o.skills.trim() : "", resume: s(o, "resume", 80), linkedin: typeof o.linkedin === "string" ? o.linkedin.trim() : "",
    github: typeof o.github === "string" ? o.github.trim() : "", message: typeof o.message === "string" ? o.message.trim() : "", consent: o.consent === true,
    website: s(o, "website", 200), source: s(o, "source", L.source),
    utm: { source: s(u, "source", L.utm), medium: s(u, "medium", L.utm), campaign: s(u, "campaign", L.utm), term: s(u, "term", L.utm), content: s(u, "content", L.utm) },
  };
}
