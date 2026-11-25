"use client";
import Link from "next/link";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { emptyEventRegistration, EVENT_LIMITS, validateEventRegistration, type EventFieldErrors, type EventRegistrationInput } from "@/lib/events";

type Phase = "idle" | "submitting" | "success" | "failure";
const FAIL_COPY: Record<string, string> = {
  not_configured: "The registration inbox is not switched on yet, so your registration was not sent.",
  rate_limited: "Too many attempts from your connection. Please wait a few minutes and try again.",
  closed: "Registration for this event is closed, so your registration was not sent.",
  full: "This event is full, so your registration was not sent.",
  already_registered: "This email address is already registered for this event, so nothing new was sent.",
  form_closed: "This form is not taking registrations right now. Please try again later or contact us another way.",
  delivery_failed: "We could not save your registration just now.",
  invalid: "Some details need fixing. Check the highlighted fields.",
};
const field = "mt-1 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-error";
const lbl = "block text-sm font-semibold";

/** Register for one event. Validation is shared with the server; what you typed survives a failed send. */
export function EventRegisterForm({ event }: { event: { slug: string; title: string } }) {
  const [v, setV] = useState<EventRegistrationInput>(() => emptyEventRegistration(event.slug));
  const [errors, setErrors] = useState<EventFieldErrors>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [failCode, setFailCode] = useState("");
  const [reference, setReference] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const started = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const set = (k: "name" | "email" | "phone" | "organization" | "website" | "consent") => (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setV((p) => ({ ...p, [k]: value }));
    if (k in errors) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (phase === "submitting") return;
    const errs = validateEventRegistration(v);
    setErrors(errs);
    if (Object.keys(errs).length) { requestAnimationFrame(() => summaryRef.current?.focus()); return; }
    setPhase("submitting");
    const q = new URLSearchParams(window.location.search);
    const payload: EventRegistrationInput = {
      ...v, source: window.location.pathname,
      utm: { source: q.get("utm_source") ?? "", medium: q.get("utm_medium") ?? "", campaign: q.get("utm_campaign") ?? "", term: q.get("utm_term") ?? "", content: q.get("utm_content") ?? "" },
    };
    try {
      const res = await fetch("/api/event-registrations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; errors?: EventFieldErrors; registrationId?: string; confirmation?: string };
      if (res.ok && body.ok === true) {
        setReference(body.registrationId ?? "");
        setConfirmation(body.confirmation ?? "");
        setPhase("success");
        track("form_submit", { cta_id: "event" });
        requestAnimationFrame(() => resultRef.current?.focus());
        return;
      }
      if (body.errors) setErrors(body.errors);
      setFailCode(body.code ?? "delivery_failed");
    } catch {
      setFailCode("delivery_failed");
    }
    setPhase("failure");
    requestAnimationFrame(() => resultRef.current?.focus());
  }

  if (phase === "success") {
    return (
      <div ref={resultRef} tabIndex={-1} role="status" className="rounded-[var(--radius-lg)] border-2 border-brand bg-wash p-8">
        <h2 className="display text-3xl">You are registered.</h2>
        <p className="mt-3 max-w-xl text-muted">Your registration for {event.title} is recorded.</p>
        {confirmation && <p className="mt-3 max-w-xl whitespace-pre-line">{confirmation}</p>}
        {reference && <p className="mt-4 max-w-xl">Your registration reference: <span className="break-all font-mono font-semibold">{reference}</span><span className="block text-sm text-muted">Keep it for your records. A confirmation email is sent if the address is valid.</span></p>}
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <Link href="/events" className="inline-block py-2 text-brand-text underline underline-offset-4">More events</Link>
          <Link href="/programs" className="inline-block py-2 text-brand-text underline underline-offset-4">Browse programs</Link>
          <Link href="/" className="inline-block py-2 text-brand-text underline underline-offset-4">Back to home</Link>
        </div>
      </div>
    );
  }

  const errList = (Object.entries(errors) as [keyof EventFieldErrors, string | undefined][]).filter(([, m]) => m);
  const err = (k: keyof EventFieldErrors) => errors[k] ? <p id={`ev-${k}-err`} className="mt-1 text-sm font-medium text-error">{errors[k]}</p> : null;
  const a11y = (k: keyof EventFieldErrors) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `ev-${k}-err` : undefined } as const);

  return (
    <form onSubmit={onSubmit} noValidate onFocus={() => { if (!started.current) { started.current = true; track("form_start", { cta_id: "event" }); } }} className="space-y-6" aria-describedby="ev-note">
      {errList.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4">
          <h2 className="font-bold text-error">Please fix {errList.length} {errList.length === 1 ? "field" : "fields"}</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">{errList.map(([k, m]) => <li key={k}><a className="underline" href={`#ev-${k}`}>{m}</a></li>)}</ul>
        </div>
      )}
      {phase === "failure" && (
        <div ref={resultRef} tabIndex={-1} role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4">
          <h2 className="font-bold text-error">Your registration was not sent</h2>
          <p className="mt-1 text-sm">{FAIL_COPY[failCode] ?? FAIL_COPY.delivery_failed} {["closed", "form_closed", "full", "already_registered"].includes(failCode) ? "" : "What you entered is still here, so you can try again."}</p>
        </div>
      )}
      <p id="ev-note" className="text-sm text-muted">Fields marked <span aria-hidden>*</span><span className="sr-only">with an asterisk</span> are required.</p>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div><label htmlFor="ev-name" className={lbl}>Full name *</label><input id="ev-name" className={field} value={v.name} onChange={set("name")} autoComplete="name" maxLength={EVENT_LIMITS.name + 20} {...a11y("name")} />{err("name")}</div>
        <div><label htmlFor="ev-phone" className={lbl}>Mobile number *</label><input id="ev-phone" type="tel" inputMode="tel" className={field} value={v.phone} onChange={set("phone")} autoComplete="tel" {...a11y("phone")} />{err("phone")}</div>
        <div className="sm:col-span-2"><label htmlFor="ev-email" className={lbl}>Email address *</label><input id="ev-email" type="email" inputMode="email" className={field} value={v.email} onChange={set("email")} autoComplete="email" {...a11y("email")} />{err("email")}</div>
        <div className="sm:col-span-2"><label htmlFor="ev-organization" className={lbl}>College or organisation</label><input id="ev-organization" className={field} value={v.organization} onChange={set("organization")} autoComplete="organization" {...a11y("organization")} />{err("organization")}</div>
      </div>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} /></label></div>
      <div>
        <label className="flex items-start gap-3 text-sm">
          <input id="ev-consent" type="checkbox" checked={v.consent} onChange={set("consent")} className="mt-1 size-5 shrink-0 accent-[var(--brand)]" {...a11y("consent")} />
          <span>I agree that DeboSkills may contact me about this event, and I have read the <Link href="/privacy-policy" className="font-semibold underline underline-offset-4">privacy notice</Link>. *</span>
        </label>{err("consent")}
      </div>
      <div>
        <button type="submit" disabled={phase === "submitting"} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-glow px-7 py-3 font-semibold text-forest transition-colors hover:bg-glow-hi disabled:opacity-60 sm:w-auto">
          {phase === "submitting" ? "Registering…" : phase === "failure" ? "Try again" : "Register now"}
        </button>
        <p className="mt-3 max-w-md text-sm text-muted">We use these details only for this event. Read how in the <Link href="/privacy-policy" className="underline underline-offset-4">privacy notice</Link>.</p>
      </div>
    </form>
  );
}
