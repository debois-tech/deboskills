"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { buttonClass } from "@/components/ui";
import type { Tag } from "@/lib/data/types";
import { signIn, signUp, type AuthState } from "./actions";

const link = "font-semibold text-ink underline underline-offset-4 hover:text-brand-text";
const card = "w-full rounded-[var(--radius-lg)] border border-line bg-wash p-5 sm:p-6";
const input = "block min-h-11 w-full rounded-[var(--radius)] border border-line-strong bg-paper px-3 text-base text-ink caret-[var(--brand)] placeholder:text-muted";
const label = "mb-1.5 block text-sm font-semibold leading-5";
const main = `${buttonClass()} !min-h-11 !py-2`;

function Password({ name, text, toggle, ...props }: { name: string; text: string; toggle: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={name} className={label}>{text}</label>
      <div className="relative">
        <input id={name} name={name} type={show ? "text" : "password"} required className={`${input} pr-12`} {...props} />
        <button type="button" aria-label={toggle} aria-pressed={show} onClick={() => setShow(!show)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-[var(--radius)] text-muted hover:text-ink aria-pressed:text-brand-text">
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
            {show && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
    </div>
  );
}

const google = <path fill="currentColor" d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.19-1.79 4.13-1.15 1.15-2.93 2.4-6.05 2.4-4.83 0-8.6-3.89-8.6-8.72s3.77-8.72 8.6-8.72c2.6 0 4.51 1.03 5.91 2.35l2.31-2.31C18.75 1.44 16.13 0 12.48 0 5.87 0 .31 5.39.31 12s5.56 12 12.17 12c3.57 0 6.27-1.17 8.37-3.36 2.16-2.16 2.84-5.21 2.84-7.67 0-.76-.05-1.47-.17-2.05H12.48z" />;
const github = <path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.800 2.800 1.300 3.500 1 .1-.800.400-1.300.800-1.600-2.700-.300-5.500-1.300-5.500-6 0-1.200.500-2.300 1.300-3.100-.200-.400-.600-1.600.100-3.200 0 0 1-.300 3.400 1.200a11.5 11.5 0 0 1 6 0c2.300-1.500 3.300-1.200 3.300-1.200.700 1.600.200 2.900.100 3.200.800.800 1.300 1.900 1.300 3.200 0 4.600-2.800 5.600-5.500 5.900.500.400.900 1.100.900 2.200v3.300c0 .300.200.700.800.600A12 12 0 0 0 12 .3" />;

const agree = (
  <p className="text-center text-xs leading-relaxed text-muted">
    By creating an account you agree to the <Link href="/terms" target="_blank" className={link}>Terms</Link> and <Link href="/privacy-policy" target="_blank" className={link}>Privacy notice</Link>.
  </p>
);

export function AuthForm({ mode, tags = [], message, next: after = null }: { mode: "login" | "signup"; tags?: Tag[]; message?: string; next?: string | null }) {
  const signup = mode === "signup";
  const keep = after ? `?next=${encodeURIComponent(after)}` : "";
  const [state, action, pending] = useActionState<AuthState, FormData>(signup ? signUp : signIn, undefined);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [mismatch, setMismatch] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  // A failed submit comes back to the first step, where the message and the fields are.
  const [seen, setSeen] = useState(state);
  if (seen !== state) { setSeen(state); if (state?.error) setStep(0); }

  const steps = ["Account", "Interests", "Done"];
  const at = state?.notice ? 2 : step;
  const need = Math.min(3, tags.length);
  const two = signup && tags.length > 0;
  /** First-step fields are filled in and the two passwords are the same. Says what is wrong when not. */
  const valid = () => {
    const f = form.current!;
    const bad = [...f.querySelectorAll<HTMLInputElement>("[data-step='0'] input")].find((el) => !el.checkValidity());
    if (bad) { bad.reportValidity(); return false; }
    const again = f.elements.namedItem("confirmPassword") as HTMLInputElement | null;
    const differs = again !== null && again.value !== (f.elements.namedItem("password") as HTMLInputElement).value;
    setMismatch(differs);
    if (differs) again.focus();
    return !differs;
  };
  const next = () => { if (valid()) setStep(1); };

  const field = (name: string, text: React.ReactNode, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={name} className={label}>{text}</label>
      <input id={name} name={name} required defaultValue={state?.values?.[name]} className={input} {...props} />
    </div>
  );

  return (
    <div className={`w-full ${two && step === 1 && !state?.notice ? "max-w-xl" : "max-w-[25rem]"}`}>
      {two && (
        <ol aria-label="Sign up steps" className="mb-3 flex justify-center gap-1.5">
          {steps.map((s, i) => <li key={s} aria-current={i === at ? "step" : undefined} className="inline-flex min-h-7 items-center rounded-full border border-line px-3 text-xs font-semibold text-muted aria-[current=step]:border-transparent aria-[current=step]:bg-glow aria-[current=step]:text-forest">{s}</li>)}
        </ol>
      )}
      {state?.notice ? (
        <div role="status" className={card}>
          <h1 className="display text-2xl">Almost there</h1>
          <p className="mt-3">{state.notice}</p>
        </div>
      ) : (
        <>
          <form ref={form} action={action} className={card} onInput={() => mismatch && setMismatch(false)}
            // Enter on the first step moves on instead of submitting without interests. Passwords are compared here so a typo does not clear them on the server round trip.
            onSubmit={(e) => { if (two && step === 0) { e.preventDefault(); next(); } else if (signup && step === 0 && !valid()) e.preventDefault(); }}>
            {after && <input type="hidden" name="next" value={after} />}
            <div data-step="0" hidden={two && step === 1} className="space-y-3">
              <h1 className="display pb-1 text-2xl">{signup ? "Create your account" : "Welcome back"}</h1>
              {message && <p role="alert" className="rounded-[var(--radius)] border border-line-strong p-3 text-sm">{message}</p>}
              {state?.error && <p role="alert" className="rounded-[var(--radius)] border border-error bg-[var(--error-bg)] p-3 text-sm font-medium text-error">{state.error}</p>}
              {signup && field("name", "Name", { autoComplete: "name", maxLength: 120 })}
              {field("email", "Email", { type: "email", autoComplete: "username", maxLength: 254 })}
              {signup && field("phone", <>Phone number <span className="font-normal text-muted">[optional]</span></>, { type: "tel", autoComplete: "tel", maxLength: 20, required: false })}
              {signup
                ? <>
                    <Password name="password" text="Password" toggle="Show password" autoComplete="new-password" minLength={8} placeholder="8 or more characters" />
                    <Password name="confirmPassword" text="Re-enter password" toggle="Show confirmation" autoComplete="new-password" minLength={8} aria-invalid={mismatch} aria-describedby={mismatch ? "mismatch" : undefined} />
                    {mismatch && <p id="mismatch" role="alert" className="text-sm font-medium text-error">The two passwords do not match.</p>}
                  </>
                : <Password name="password" text="Password" toggle="Show password" autoComplete="current-password" />}
              <div className="space-y-3 pt-2">
                {two
                  ? <button key="next" type="button" onClick={next} className={`${main} w-full`}>Continue</button>
                  : <>
                      <button type="submit" disabled={pending} className={`${main} w-full`}>{signup ? (pending ? "Creating account…" : "Create account") : (pending ? "Logging in…" : "Log in")}</button>
                      {signup && agree}
                    </>}
              </div>
              <div aria-hidden className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</div>
              {/* UI only for now. Wiring later: supabase.auth.signInWithOAuth({ provider }) with redirectTo /auth/callback. */}
              <div className="grid grid-cols-2 gap-2">
                {([["Google", google], ["GitHub", github]] as const).map(([name, mark]) => (
                  <button key={name} type="button" disabled aria-describedby="oauth-soon" className="inline-flex min-h-11 cursor-not-allowed items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold text-muted opacity-60">
                    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24">{mark}</svg>{name}
                  </button>
                ))}
              </div>
              <p id="oauth-soon" className="text-center text-xs text-muted">Google and GitHub sign-in are coming soon.</p>
            </div>
            {two && (
              <fieldset hidden={step !== 1} className="min-w-0 text-center">
                <legend className="w-full"><span className="display block text-2xl sm:text-3xl">What are you into?</span></legend>
                <p className="mt-2 text-sm text-muted">Pick at least {need}. We show you matching programs, events and certifications first.</p>
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {tags.map((t) => (
                    <label key={t.id} className="flex min-h-14 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-line bg-paper p-2 text-sm font-semibold transition-colors has-checked:border-transparent has-checked:bg-glow has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#4aae5e]">
                      <input type="checkbox" name="interest_ids" value={t.id} className="sr-only" checked={picked.includes(t.id)}
                        onChange={(e) => setPicked(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))} />
                      {t.name}
                    </label>
                  ))}
                </div>
                <p aria-live="polite" className="mt-4 text-sm text-muted">{picked.length} of {need} picked</p>
                <div className="mb-3 mt-3 flex justify-center gap-3">
                  <button type="button" onClick={() => setStep(0)} className={`${buttonClass("secondary")} !min-h-11 !py-2`}>Back</button>
                  <button type="submit" disabled={pending || picked.length < need} className={main}>{pending ? "Creating account…" : "Finish"}</button>
                </div>
                {agree}
              </fieldset>
            )}
          </form>
          {!(two && step === 1) && (
            <p className="mt-2 flex min-h-11 items-center justify-center gap-1.5 text-sm text-muted">
              {signup ? <>Already have an account? <Link href={`/login${keep}`} className={`${link} inline-flex min-h-11 items-center`}>Log in</Link></> : <>New here? <Link href={`/signup${keep}`} className={`${link} inline-flex min-h-11 items-center`}>Sign up</Link></>}
            </p>
          )}
        </>
      )}
    </div>
  );
}
