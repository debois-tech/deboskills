import { asObject, contactErrors, emptyUtm, parseUtm, s, t, type Utm } from "@/lib/submissions/fields";

/** The event registration form: shared by the browser (inline errors) and the server (authoritative). */
export type EventRegistrationInput = {
  event: string; // slug
  name: string; email: string; phone: string; organization: string; consent: boolean;
  /** honeypot: real visitors never fill this */
  website: string;
  source: string;
  utm: Utm;
};
export type EventFieldErrors = Partial<Record<"name" | "email" | "phone" | "organization" | "consent", string>>;

export const EVENT_LIMITS = { name: 100, email: 254, organization: 120, source: 200 } as const;

export const emptyEventRegistration = (event = ""): EventRegistrationInput => ({
  event, name: "", email: "", phone: "", organization: "", consent: false, website: "", source: "", utm: emptyUtm(),
});

export function validateEventRegistration(v: EventRegistrationInput): EventFieldErrors {
  const e: EventFieldErrors = contactErrors(v, EVENT_LIMITS);
  if (v.organization.length > EVENT_LIMITS.organization) e.organization = `Keep this under ${EVENT_LIMITS.organization} characters.`;
  if (!v.consent) e.consent = "Please confirm that we may contact you about this event.";
  return e;
}

/** Untrusted JSON to the typed shape (server side). Unknown fields are dropped; long values are truncated, never trusted. */
export function parseEventRegistration(raw: unknown): EventRegistrationInput | null {
  const o = asObject(raw);
  if (!o) return null;
  return {
    event: s(o, "event", 80), name: t(o, "name"), email: t(o, "email"), phone: t(o, "phone"), organization: t(o, "organization"),
    consent: o.consent === true, website: s(o, "website", 200), source: s(o, "source", EVENT_LIMITS.source), utm: parseUtm(o.utm),
  };
}
