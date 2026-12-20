"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { INTENTS, SITE, type Intent } from "@/content/site";
import type { ProgramOption } from "@/lib/data/types";
import { fieldClass as field, labelClass as lbl } from "@/components/ui";
import { track } from "@/lib/analytics";
import { emptyLead, LIMITS, validateLead, type FieldErrors, type LeadInput } from "@/lib/leads";

type Phase = "idle" | "submitting" | "success" | "failure";
const FAIL_COPY: Record<string, string> = {
  not_configured: "The enquiry inbox is not switched on yet, so your message was not sent.",
  rate_limited: "Too many attempts from your connection. Please wait a few minutes and try again.",
  form_closed: "This form is not taking submissions right now. Please try again later or contact us another way.",
  delivery_failed: "We could not save your details just now.",
  invalid: "Some details need fixing. Check the highlighted fields.",
};

/** The one enquiry/application form (Apply, Contact, program pages). Validation is shared with the server; typed input survives a failed send. */
export function LeadForm({ programs, certifications = [], initialIntent = "enquiry", initialProgram = "", initialCertification = "", contactEmail = SITE.email }: {
  /** shown in the failure message; the page passes the address from Settings */
  contactEmail?: string;
  programs: ProgramOption[]; certifications?: { slug: string; name: string }[]; initialIntent?: Intent; initialProgram?: string; initialCertification?: string;
}) {
  const prog = programs.some((p) => p.slug === initialProgram) ? initialProgram : "";
  const cert = certifications.some((c) => c.slug === initialCertification) ? initialCertification : "";
  const [v, setV] = useState<LeadInput>(() => emptyLead(initialIntent, prog, cert));
  const started = useRef(false);
  // The page may learn its ?program= etc. only after hydration; take them in without remounting, but never over what the visitor has started on.
  useEffect(() => {
    if (started.current) return;
    setV((p) => (p.intent === initialIntent && p.program === prog && p.certification === cert ? p : { ...p, intent: initialIntent, program: prog, certification: cert }));
  }, [initialIntent, prog, cert]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [failCode, setFailCode] = useState("");
  const [reference, setReference] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [batchDropped, setBatchDropped] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const set = (k: "intent" | "name" | "email" | "phone" | "organization" | "program" | "certification" | "batch" | "education" | "message" | "website" | "consent") =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value = e.target instanceof HTMLInputElement && e.target.type === "checkbox" ? e.target.checked : e.target.value;
      setV((p) => ({ ...p, [k]: value }));
      if (k in errors) setErrors((p) => ({ ...p, [k]: undefined }));
    };
  const onStart = () => {
    if (!started.current) { started.current = true; track("form_start", { cta_id: "lead", program_slug: v.program || undefined }); }
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (phase === "submitting") return;
    const errs = validateLead(v);
    setErrors(errs);
    if (Object.keys(errs).length) { requestAnimationFrame(() => summaryRef.current?.focus()); return; }
    setPhase("submitting");
    const q = new URLSearchParams(window.location.search);
    const payload: LeadInput = {
      ...v,
      source: window.location.pathname,
      utm: { source: q.get("utm_source") ?? "", medium: q.get("utm_medium") ?? "", campaign: q.get("utm_campaign") ?? "", term: q.get("utm_term") ?? "", content: q.get("utm_content") ?? "" },
    };
    try {
      // Applying as a learner makes an application (with a reference number); the other two intents are plain enquiries.
      const res = await fetch(v.intent === "learner" ? "/api/applications" : "/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; errors?: FieldErrors; applicationId?: string; batchDropped?: boolean; confirmation?: string };
      if (res.ok && body.ok === true) {
        setReference(body.applicationId ?? "");
        setConfirmation(body.confirmation ?? "");
        setBatchDropped(body.batchDropped === true);
        setPhase("success");
        track("form_submit", { cta_id: "lead", program_slug: v.program || undefined });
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
        <h2 className="display text-3xl">{reference ? "Thanks. Your application was sent." : "Thanks. Your details were sent."}</h2>
        <p className="mt-3 max-w-xl text-muted">DeboSkills has received your {reference ? "application" : "enquiry"}. Any follow-up uses the email address or phone number you gave.</p>
        {confirmation && <p className="mt-3 max-w-xl whitespace-pre-line">{confirmation}</p>}
        {batchDropped && <p className="mt-3 max-w-xl">The batch you chose is no longer open, so your application was saved without one.</p>}
        {reference && <p className="mt-4 max-w-xl">Your application reference: <span className="break-all font-mono font-semibold">{reference}</span><span className="block text-sm text-muted">Keep it for your records. A confirmation email is sent if the address is valid.</span></p>}
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <Link href="/programs" className="inline-block py-2 text-brand-text underline underline-offset-4">Browse programs</Link>
          <Link href="/faqs" className="inline-block py-2 text-brand-text underline underline-offset-4">Read the FAQs</Link>
          <Link href="/" className="inline-block py-2 text-brand-text underline underline-offset-4">Back to home</Link>
        </div>
      </div>
    );
  }

  const programBatches = programs.find((p) => p.slug === v.program)?.batches ?? [];
  const errList = (Object.entries(errors) as [keyof FieldErrors, string | undefined][]).filter(([, m]) => m);
  const err = (k: keyof FieldErrors) => errors[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{errors[k]}</p> : null;
  const a11y = (k: keyof FieldErrors) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `${k}-err` : undefined } as const);

  return (
    <form onSubmit={onSubmit} noValidate onFocus={onStart} className="space-y-6" aria-describedby="form-note">
      {errList.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4">
          <h2 className="font-bold text-error">Please fix {errList.length} {errList.length === 1 ? "field" : "fields"}</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {errList.map(([k, m]) => <li key={k}><a className="underline" href={`#f-${k}`}>{m}</a></li>)}
          </ul>
        </div>
      )}
      {phase === "failure" && (
        <div ref={resultRef} tabIndex={-1} role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4">
          <h2 className="font-bold text-error">Your details were not sent</h2>
          <p className="mt-1 text-sm">
            {FAIL_COPY[failCode] ?? FAIL_COPY.delivery_failed} What you entered is still here, so you can try again
            {contactEmail ? <>, or write to <a className="font-semibold underline" href={`mailto:${contactEmail}`}>{contactEmail}</a></> : ""}.
          </p>
        </div>
      )}
      <p id="form-note" className="text-sm text-muted">Fields marked <span aria-hidden>*</span><span className="sr-only">with an asterisk</span> are required.</p>

      <fieldset>
        <legend className={lbl}>What is this about? *</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {INTENTS.map((i) => (
            <label key={i.value} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--radius)] border border-line-strong p-4 text-[15px] font-semibold transition-colors has-[:checked]:border-2 has-[:checked]:border-brand-text has-[:checked]:bg-wash has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand">
              <input type="radio" name="intent" value={i.value} checked={v.intent === i.value} onChange={set("intent")} className="mt-1 size-4 accent-[var(--brand)]" />
              {i.label}
            </label>
          ))}
        </div>
        {err("intent")}
      </fieldset>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="f-name" className={lbl}>Full name *</label>
          <input id="f-name" className={field} value={v.name} onChange={set("name")} autoComplete="name" maxLength={LIMITS.name + 20} {...a11y("name")} />{err("name")}
        </div>
        <div>
          <label htmlFor="f-phone" className={lbl}>Phone number *</label>
          <input id="f-phone" type="tel" inputMode="tel" className={field} value={v.phone} onChange={set("phone")} autoComplete="tel" {...a11y("phone")} />{err("phone")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-email" className={lbl}>Email address *</label>
          <input id="f-email" type="email" inputMode="email" className={field} value={v.email} onChange={set("email")} autoComplete="email" {...a11y("email")} />{err("email")}
        </div>
        {(v.intent === "institution" || v.intent === "learner") && (
          <div className="sm:col-span-2">
            <label htmlFor="f-organization" className={lbl}>{v.intent === "institution" ? "Institution or company *" : "College or organisation"}</label>
            <input id="f-organization" className={field} value={v.organization} onChange={set("organization")} autoComplete="organization" {...a11y("organization")} />{err("organization")}
          </div>
        )}
        {v.intent === "learner" && (
          <div className="sm:col-span-2">
            <label htmlFor="f-education" className={lbl}>Education</label>
            <input id="f-education" className={field} value={v.education} onChange={set("education")} maxLength={LIMITS.education + 20} placeholder="For example, BTech final year" {...a11y("education")} />{err("education")}
          </div>
        )}
        {programs.length > 0 && (
          <div className="sm:col-span-2">
            <label htmlFor="f-program" className={lbl}>Program you are interested in</label>
            <select id="f-program" className={field} value={v.program} onChange={set("program")} {...a11y("program")}>
              <option value="">No preference yet</option>
              {programs.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
            </select>{err("program")}
          </div>
        )}
        {v.intent === "learner" && programBatches.length > 0 && (
          <div className="sm:col-span-2">
            <label htmlFor="f-batch" className={lbl}>Preferred batch</label>
            <select id="f-batch" className={field} value={v.batch} onChange={set("batch")} {...a11y("batch")}>
              <option value="">No preference</option>
              {programBatches.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>{err("batch")}
          </div>
        )}
        {certifications.length > 0 && (
          <div className="sm:col-span-2">
            <label htmlFor="f-certification" className={lbl}>Certification you are interested in</label>
            <select id="f-certification" className={field} value={v.certification} onChange={set("certification")} {...a11y("certification")}>
              <option value="">None</option>
              {certifications.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>{err("certification")}
          </div>
        )}
        <div className="sm:col-span-2">
          <label htmlFor="f-message" className={lbl}>Message</label>
          <textarea id="f-message" rows={4} className={field} value={v.message} onChange={set("message")} {...a11y("message")} />{err("message")}
        </div>
      </div>

      {/* Honeypot: hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} /></label>
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input id="f-consent" type="checkbox" checked={v.consent} onChange={set("consent")} className="mt-1 size-5 shrink-0 accent-[var(--brand)]" {...a11y("consent")} />
          <span>I agree that DeboSkills may contact me about this enquiry, and I have read the <Link href="/privacy-policy" className="font-semibold underline underline-offset-4">privacy notice</Link>. *</span>
        </label>{err("consent")}
      </div>

      <div>
        <button type="submit" disabled={phase === "submitting"}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-glow px-7 py-3 font-semibold text-forest transition-colors hover:bg-glow-hi disabled:opacity-60 sm:w-auto">
          {phase === "submitting" ? "Sending…" : phase === "failure" ? "Try again" : v.intent === "learner" ? "Send application" : "Send details"}
        </button>
        <p className="mt-3 max-w-md text-sm text-muted">We use these details only to reply about your enquiry. Read how in the <Link href="/privacy-policy" className="underline underline-offset-4">privacy notice</Link>.</p>
      </div>
    </form>
  );
}
