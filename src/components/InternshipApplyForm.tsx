"use client";
import Link from "next/link";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { emptyInternshipApplication, INTERNSHIP_LIMITS, RESUME_MAX_BYTES, validateInternshipApplication, type InternshipFieldErrors, type InternshipApplicationInput } from "@/lib/internships";

type Phase = "idle" | "uploading" | "submitting" | "success" | "failure";
const FAIL_COPY: Record<string, string> = {
  not_configured: "The application inbox is not switched on yet, so your application was not sent.",
  rate_limited: "Too many attempts from your connection. Please wait a few minutes and try again.",
  closed: "Applications for this internship are closed, so your application was not sent.",
  already_applied: "This email address has already applied for this internship, so nothing new was sent.",
  upload_failed: "We could not upload your resume just now.",
  form_closed: "This form is not taking applications right now. Please try again later or contact us another way.",
  delivery_failed: "We could not save your application just now.",
  invalid: "Some details need fixing. Check the highlighted fields.",
};
// A stand-in used only to run the shared validator before the real file has been uploaded.
const PLACEHOLDER = "uploads/00000000-0000-4000-8000-000000000000.pdf";

const field = "mt-1 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-error";
const lbl = "block text-sm font-semibold";

/** Apply for one internship. The PDF goes straight from the browser to private storage through a one-time link; the form then sends only its name. */
export function InternshipApplyForm({ internship }: { internship: { slug: string; title: string } }) {
  const [v, setV] = useState<InternshipApplicationInput>(() => emptyInternshipApplication(internship.slug));
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<InternshipFieldErrors>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [failCode, setFailCode] = useState("");
  const [reference, setReference] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const uploaded = useRef<{ file: File; path: string } | null>(null);
  const started = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const set = (k: "name" | "email" | "phone" | "college" | "education" | "skills" | "linkedin" | "github" | "message" | "website" | "consent") =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = e.target instanceof HTMLInputElement && e.target.type === "checkbox" ? e.target.checked : e.target.value;
      setV((p) => ({ ...p, [k]: value }));
      if (k in errors) setErrors((p) => ({ ...p, [k]: undefined }));
    };
  const onStart = () => { if (!started.current) { started.current = true; track("form_start", { cta_id: "internship" }); } };

  function fileProblem(f: File | null): string | undefined {
    if (!f) return "Upload your resume as a PDF.";
    if (f.size > RESUME_MAX_BYTES) return "The resume is over 4 MB. Upload a smaller PDF.";
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return "The resume must be a PDF file.";
    return undefined;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (phase === "uploading" || phase === "submitting") return;
    const errs = validateInternshipApplication({ ...v, resume: PLACEHOLDER });
    errs.resume = fileProblem(file);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) { requestAnimationFrame(() => summaryRef.current?.focus()); return; }

    try {
      // 1) a one-time upload link, 2) the PDF straight to storage (skipped when this exact file is already there from a failed try)
      let path = uploaded.current?.file === file ? uploaded.current.path : "";
      if (!path) {
        setPhase("uploading");
        const sign = await fetch("/api/internship-resume", { method: "POST" });
        const signed = (await sign.json().catch(() => ({}))) as { ok?: boolean; code?: string; path?: string; url?: string };
        if (!sign.ok || !signed.ok || !signed.url || !signed.path) { setFailCode(signed.code ?? "upload_failed"); setPhase("failure"); requestAnimationFrame(() => resultRef.current?.focus()); return; }
        const put = await fetch(signed.url, { method: "PUT", headers: { "Content-Type": "application/pdf" }, body: file });
        if (!put.ok) { setFailCode("upload_failed"); setPhase("failure"); requestAnimationFrame(() => resultRef.current?.focus()); return; }
        path = signed.path;
        uploaded.current = { file: file!, path };
      }
      // 3) the application itself
      setPhase("submitting");
      const q = new URLSearchParams(window.location.search);
      const payload: InternshipApplicationInput = {
        ...v, resume: path, source: window.location.pathname,
        utm: { source: q.get("utm_source") ?? "", medium: q.get("utm_medium") ?? "", campaign: q.get("utm_campaign") ?? "", term: q.get("utm_term") ?? "", content: q.get("utm_content") ?? "" },
      };
      const res = await fetch("/api/internship-applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; errors?: InternshipFieldErrors; applicationId?: string; confirmation?: string };
      if (res.ok && body.ok === true) {
        setReference(body.applicationId ?? "");
        setConfirmation(body.confirmation ?? "");
        setPhase("success");
        track("form_submit", { cta_id: "internship" });
        requestAnimationFrame(() => resultRef.current?.focus());
        return;
      }
      if (body.errors) { setErrors(body.errors); if (body.errors.resume) uploaded.current = null; }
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
        <h2 className="display text-3xl">Thanks. Your application was sent.</h2>
        <p className="mt-3 max-w-xl text-muted">DeboSkills has received your application and resume for {internship.title}. Any follow-up uses the email address or phone number you gave.</p>
        {confirmation && <p className="mt-3 max-w-xl whitespace-pre-line">{confirmation}</p>}
        {reference && <p className="mt-4 max-w-xl">Your application reference: <span className="break-all font-mono font-semibold">{reference}</span><span className="block text-sm text-muted">Keep it for your records. A confirmation email is sent if the address is valid.</span></p>}
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <Link href="/internships" className="inline-block py-2 text-brand-text underline underline-offset-4">More internships</Link>
          <Link href="/programs" className="inline-block py-2 text-brand-text underline underline-offset-4">Browse programs</Link>
          <Link href="/" className="inline-block py-2 text-brand-text underline underline-offset-4">Back to home</Link>
        </div>
      </div>
    );
  }

  const errList = (Object.entries(errors) as [keyof InternshipFieldErrors, string | undefined][]).filter(([, m]) => m);
  const err = (k: keyof InternshipFieldErrors) => errors[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{errors[k]}</p> : null;
  const a11y = (k: keyof InternshipFieldErrors) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `${k}-err` : undefined } as const);
  const busy = phase === "uploading" || phase === "submitting";

  return (
    <form onSubmit={onSubmit} noValidate onFocus={onStart} className="space-y-6" aria-describedby="intern-note">
      {errList.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4">
          <h2 className="font-bold text-error">Please fix {errList.length} {errList.length === 1 ? "field" : "fields"}</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">{errList.map(([k, m]) => <li key={k}><a className="underline" href={`#i-${k}`}>{m}</a></li>)}</ul>
        </div>
      )}
      {phase === "failure" && (
        <div ref={resultRef} tabIndex={-1} role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4">
          <h2 className="font-bold text-error">Your application was not sent</h2>
          <p className="mt-1 text-sm">{FAIL_COPY[failCode] ?? FAIL_COPY.delivery_failed} {failCode === "closed" || failCode === "form_closed" || failCode === "already_applied" ? "" : "What you entered is still here, so you can try again."}</p>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">{phase === "uploading" ? "Uploading your resume." : phase === "submitting" ? "Sending your application." : ""}</p>
      <p id="intern-note" className="text-sm text-muted">Fields marked <span aria-hidden>*</span><span className="sr-only">with an asterisk</span> are required.</p>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div><label htmlFor="i-name" className={lbl}>Full name *</label><input id="i-name" className={field} value={v.name} onChange={set("name")} autoComplete="name" maxLength={INTERNSHIP_LIMITS.name + 20} {...a11y("name")} />{err("name")}</div>
        <div><label htmlFor="i-phone" className={lbl}>Phone number *</label><input id="i-phone" type="tel" inputMode="tel" className={field} value={v.phone} onChange={set("phone")} autoComplete="tel" {...a11y("phone")} />{err("phone")}</div>
        <div className="sm:col-span-2"><label htmlFor="i-email" className={lbl}>Email address *</label><input id="i-email" type="email" inputMode="email" className={field} value={v.email} onChange={set("email")} autoComplete="email" {...a11y("email")} />{err("email")}</div>
        <div><label htmlFor="i-college" className={lbl}>College or university *</label><input id="i-college" className={field} value={v.college} onChange={set("college")} autoComplete="organization" {...a11y("college")} />{err("college")}</div>
        <div><label htmlFor="i-education" className={lbl}>Education or course</label><input id="i-education" className={field} value={v.education} onChange={set("education")} placeholder="For example, BTech final year" {...a11y("education")} />{err("education")}</div>
        <div className="sm:col-span-2"><label htmlFor="i-skills" className={lbl}>Relevant skills</label><textarea id="i-skills" rows={3} className={field} value={v.skills} onChange={set("skills")} {...a11y("skills")} />{err("skills")}</div>
        <div className="sm:col-span-2">
          <label htmlFor="i-resume" className={lbl}>Resume (PDF, up to 4 MB) *</label>
          <input id="i-resume" type="file" accept="application/pdf,.pdf" className={`${field} file:mr-4 file:rounded-full file:border-0 file:bg-forest-3 file:px-4 file:py-1.5 file:font-semibold file:text-ink`}
            onChange={(e) => { setFile(e.target.files?.[0] ?? null); uploaded.current = null; if (errors.resume) setErrors((p) => ({ ...p, resume: undefined })); }} {...a11y("resume")} />
          {file && !errors.resume && <p className="mt-1 text-sm text-muted">{file.name} ({(file.size / 1024).toFixed(0)} KB)</p>}
          {err("resume")}
        </div>
        <div><label htmlFor="i-linkedin" className={lbl}>LinkedIn address</label><input id="i-linkedin" type="url" inputMode="url" className={field} value={v.linkedin} onChange={set("linkedin")} placeholder="https://" {...a11y("linkedin")} />{err("linkedin")}</div>
        <div><label htmlFor="i-github" className={lbl}>GitHub or portfolio address</label><input id="i-github" type="url" inputMode="url" className={field} value={v.github} onChange={set("github")} placeholder="https://" {...a11y("github")} />{err("github")}</div>
        <div className="sm:col-span-2"><label htmlFor="i-message" className={lbl}>Anything else you want us to know</label><textarea id="i-message" rows={4} className={field} value={v.message} onChange={set("message")} {...a11y("message")} />{err("message")}</div>
      </div>

      {/* Honeypot: hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} /></label></div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input id="i-consent" type="checkbox" checked={v.consent} onChange={set("consent")} className="mt-1 size-5 shrink-0 accent-[var(--brand)]" {...a11y("consent")} />
          <span>I agree that DeboSkills may contact me about this application and keep my resume for it, and I have read the <Link href="/privacy-policy" className="font-semibold underline underline-offset-4">privacy notice</Link>. *</span>
        </label>{err("consent")}
      </div>

      <div>
        <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-glow px-7 py-3 font-semibold text-forest transition-colors hover:bg-glow-hi disabled:opacity-60 sm:w-auto">
          {phase === "uploading" ? "Uploading resume…" : phase === "submitting" ? "Sending…" : phase === "failure" ? "Try again" : "Send application"}
        </button>
        <p className="mt-3 max-w-md text-sm text-muted">We use these details and your resume only to review this application. Read how in the <Link href="/privacy-policy" className="underline underline-offset-4">privacy notice</Link>.</p>
      </div>
    </form>
  );
}
