"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { buttonClass, fieldClass, labelClass } from "@/components/ui";
import { track } from "@/lib/analytics";
import { emptyTalk, validateTalk, type TalkErrors, type TalkInput } from "@/lib/leads";
import { submitTalk, type TalkResult } from "@/lib/talk-actions";

const FIELDS = [
  { k: "name", label: "Your name", autoComplete: "name" },
  { k: "phone", label: "Phone number", autoComplete: "tel", type: "tel" },
  { k: "email", label: "Email address", autoComplete: "email", type: "email" },
  { k: "city", label: "City", autoComplete: "address-level2", half: true },
  { k: "state", label: "State", autoComplete: "address-level1", half: true },
] as const;

/** The popup's modal <dialog> and form (loaded on demand by TalkPopup). Native dialog: focus trap, Escape and focus return come with it. `onClose(sent)` runs however it closes. */
export default function TalkDialog({ onClose }: { onClose: (sent: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const downOn = useRef<EventTarget | null>(null); // where the press began: a drag out of a field must not count as a backdrop click
  const [v, setV] = useState<TalkInput>(emptyTalk);
  const [errors, setErrors] = useState<TalkErrors>({});
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); nameRef.current?.focus(); }, []);
  useEffect(() => { if (sent) doneRef.current?.focus(); }, [sent]);

  const set = (k: keyof TalkInput) => (e: ChangeEvent<HTMLInputElement>) => {
    setV((p) => ({ ...p, [k]: e.target.value }));
    if (k in errors) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const close = () => { if (!pending) ref.current?.close(); }; // a send in flight decides the snooze (30 days), so nothing closes before it ends

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    const errs = validateTalk(v);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) { requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()); return; }
    setError("");
    start(async () => {
      const r = await submitTalk({ ...v, source: window.location.pathname }).catch((): TalkResult => ({ ok: false, error: "We could not send that just now. Please try again." }));
      if (r.ok) { setSent(true); track("form_submit", { cta_id: "talk" }); return; }
      if (r.errors) setErrors(r.errors);
      setError(r.error ?? "Some details need fixing.");
    });
  }

  return (
    <dialog ref={ref} aria-labelledby="talk-title" onClose={() => onClose(sent)} onCancel={(e) => { if (pending) e.preventDefault(); }}
      onPointerDown={(e) => { downOn.current = e.target; }} onClick={(e) => { if (e.target === ref.current && downOn.current === ref.current) close(); }}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(28rem,calc(100%-1.5rem))] overflow-y-auto rounded-[var(--radius-lg)] border border-line bg-wash p-0 text-ink backdrop:bg-black/70">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id="talk-title" className="display text-2xl sm:text-3xl">{sent ? "Thanks, we will call you." : "Talk to us"}</h2>
          <button type="button" onClick={close} className="-mr-2 -mt-1 inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-semibold text-muted hover:text-ink">Close</button>
        </div>
        {sent ? (
          <div ref={doneRef} tabIndex={-1} role="status" className="mt-3 outline-none">
            <p className="text-muted">We have your details and will get back to you on the phone number or email you gave.</p>
            <button type="button" onClick={close} className={`${buttonClass("primary")} mt-6 w-full`}>Done</button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="mt-2">
            <p className="text-sm text-muted">Leave your details and our team will reach out. All fields are required.</p>
            {error && <p role="alert" className="mt-4 rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-3 text-sm font-medium text-error">{error}</p>}
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
              {FIELDS.map((f) => (
                <div key={f.k} className={"half" in f ? "" : "col-span-2"}>
                  <label htmlFor={`talk-${f.k}`} className={labelClass}>{f.label}</label>
                  <input id={`talk-${f.k}`} ref={f.k === "name" ? nameRef : undefined} className={fieldClass} value={v[f.k]} onChange={set(f.k)} autoComplete={f.autoComplete}
                    type={"type" in f ? f.type : "text"}
                    aria-invalid={errors[f.k] ? true : undefined} aria-describedby={errors[f.k] ? `talk-${f.k}-err` : undefined} />
                  {errors[f.k] && <p id={`talk-${f.k}-err`} className="mt-1 text-sm font-medium text-error">{errors[f.k]}</p>}
                </div>
              ))}
            </div>
            {/* Honeypot: hidden from people and assistive tech. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} /></label>
            </div>
            <button type="submit" disabled={pending} className={`${buttonClass("primary")} mt-6 w-full`}>{pending ? "Sending…" : "Send details"}</button>
            <p className="mt-3 text-xs text-muted">Used only to reply to you. See the <Link href="/privacy-policy" onClick={close} className="underline underline-offset-4">privacy notice</Link>.</p>
          </form>
        )}
      </div>
    </dialog>
  );
}
