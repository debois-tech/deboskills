"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { adminField, adminLabel } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui";
import type { Tag } from "@/lib/data/types";
import { signIn, signUp, type AuthState } from "./actions";

const link = "font-semibold underline underline-offset-4";
const card = "light-surface mx-auto w-full max-w-md rounded-[var(--radius-lg)] p-6 sm:p-8";

export function AuthForm({ mode, tags = [], message, next: after = null }: { mode: "login" | "signup"; tags?: Tag[]; message?: string; next?: string | null }) {
  const signup = mode === "signup";
  const keep = after ? `?next=${encodeURIComponent(after)}` : "";
  const [state, action, pending] = useActionState<AuthState, FormData>(signup ? signUp : signIn, undefined);
  const [show, setShow] = useState(false);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const form = useRef<HTMLFormElement>(null);

  // A failed submit comes back to the first step, where the message and the fields are.
  const [seen, setSeen] = useState(state);
  if (seen !== state) { setSeen(state); if (state?.error) setStep(0); }

  const steps = tags.length ? ["Account", "Interests", "Done"] : ["Account", "Done"];
  const at = state?.notice ? steps.length - 1 : step;
  const need = Math.min(3, tags.length);
  const two = signup && tags.length > 0;
  const next = () => {
    const f = form.current!;
    const bad = [...f.querySelectorAll<HTMLInputElement>("[data-step='0'] input")].find((el) => !el.checkValidity());
    if (bad) return void bad.reportValidity();
    setStep(1);
  };

  const field = (name: string, label: React.ReactNode, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={name} className={adminLabel}>{label}</label>
      <input id={name} name={name} required defaultValue={state?.values?.[name]} className={adminField} {...props} />
    </div>
  );
  const secret = { type: show ? "text" : "password", ...(signup ? { autoComplete: "new-password", minLength: 8 } : { autoComplete: "current-password" }) };

  return (
    <>
      {signup && (
        <ol aria-label="Sign up steps" className="mb-6 flex flex-wrap justify-center gap-2">
          {steps.map((s, i) => <li key={s} aria-current={i === at ? "step" : undefined} className="inline-flex min-h-9 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-muted aria-[current=step]:border-transparent aria-[current=step]:bg-glow aria-[current=step]:text-forest">{s}</li>)}
        </ol>
      )}
      {state?.notice ? (
        <div role="status" className={card}>
          <h1 className="display text-3xl">Almost there.</h1>
          <p className="mt-3 text-lg">{state.notice}</p>
        </div>
      ) : (
        <form ref={form} action={action} className={two && step === 1 ? "" : card}
          // Enter on the first step moves on instead of submitting without interests.
          onSubmit={(e) => { if (two && step === 0) { e.preventDefault(); next(); } }}>
          {after && <input type="hidden" name="next" value={after} />}
          <div data-step="0" hidden={two && step === 1} className="space-y-5">
            <h1 className="display text-3xl sm:text-4xl">{signup ? "Create your account." : "Sign in."}</h1>
            {!signup && <p className="text-muted">Students and admins use this same form.</p>}
            {message && <p role="alert" className="rounded-[var(--radius)] border border-line-strong p-3">{message}</p>}
            {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-3 font-medium text-error">{state.error}</p>}
            {/* UI only for now. Wiring later: supabase.auth.signInWithOAuth({ provider }) with redirectTo /auth/callback. */}
            <div className="grid gap-2">
              {["Google", "GitHub"].map((p) => (
                <button key={p} type="button" disabled className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`}>Continue with {p} (coming soon)</button>
              ))}
            </div>
            {signup && field("name", "Name", { autoComplete: "name", maxLength: 120 })}
            {field("email", "Email", { type: "email", autoComplete: "username", maxLength: 254 })}
            {signup && field("phone", <>Phone number <span className="font-normal text-muted">[optional]</span></>, { type: "tel", autoComplete: "tel", maxLength: 20, required: false })}
            {field("password", "Password", secret)}
            {signup && field("confirmPassword", "Re-enter password", secret)}
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-5 accent-[var(--brand)]" />
              Show password
            </label>
            {two
              ? <button key="next" type="button" onClick={next} className={`${buttonClass()} w-full`}>Continue</button>
              : <button type="submit" disabled={pending} className={`${buttonClass()} w-full`}>{signup ? (pending ? "Creating account…" : "Create account") : (pending ? "Logging in…" : "Log in")}</button>}
            <p className="text-center text-sm text-muted">
              {signup ? <>Already have an account? <Link href={`/login${keep}`} className={link}>Log in</Link></> : <>New here? <Link href={`/signup${keep}`} className={link}>Create an account</Link></>}
            </p>
          </div>
          {two && (
            <fieldset hidden={step !== 1} className="text-center">
              <legend className="w-full"><span className="display block text-3xl sm:text-5xl">What are you into?</span></legend>
              <p className="mt-3 text-lg text-muted">Pick at least {need}. We show you matching programs, events and certifications first.</p>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {tags.map((t) => (
                  <label key={t.id} className="flex min-h-[84px] cursor-pointer items-center justify-center rounded-[var(--radius-lg)] border border-line bg-wash p-3 font-semibold transition-colors has-checked:border-transparent has-checked:bg-glow has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#4aae5e]">
                    <input type="checkbox" name="interest_ids" value={t.id} className="sr-only" checked={picked.includes(t.id)}
                      onChange={(e) => setPicked(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))} />
                    {t.name}
                  </label>
                ))}
              </div>
              <p aria-live="polite" className="mt-6 text-sm text-muted">{picked.length} of {need} picked</p>
              <div className="mt-4 flex justify-center gap-3">
                <button type="button" onClick={() => setStep(0)} className={buttonClass("secondary")}>Back</button>
                <button type="submit" disabled={pending || picked.length < need} className={buttonClass()}>{pending ? "Creating account…" : "Finish"}</button>
              </div>
            </fieldset>
          )}
        </form>
      )}
    </>
  );
}
