"use client";
import { useActionState, useState } from "react";
import { adminButton, adminField, adminLabel } from "@/components/admin/ui";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, undefined);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="mt-8 space-y-5">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-3 font-medium text-error">{state.error}</p>}
      <div>
        <label htmlFor="email" className={adminLabel}>Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={adminField} />
      </div>
      <div>
        <label htmlFor="password" className={adminLabel}>Password</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className={`${adminField} pr-12`} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-controls="password"
            className="absolute right-0 top-1 inline-flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:text-ink">
            <span className="sr-only">{show ? "Hide password" : "Show password"}</span>
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
              {show && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </div>
      </div>
      <button type="submit" disabled={pending} className={`${adminButton} w-full`}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
