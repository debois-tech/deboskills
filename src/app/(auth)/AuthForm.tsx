"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { adminButton, adminButtonQuiet, adminField, adminLabel } from "@/components/admin/ui";
import { signIn, signUp, type AuthState } from "./actions";

const link = "font-semibold text-ink underline underline-offset-4";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const signup = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(signup ? signUp : signIn, undefined);
  const [show, setShow] = useState(false);
  if (state?.notice) return <p role="status" className="mt-8 rounded-[var(--radius)] border border-line-strong p-4">{state.notice}</p>;

  const field = (name: string, label: React.ReactNode, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={name} className={adminLabel}>{label}</label>
      <input id={name} name={name} required defaultValue={state?.values?.[name]} className={adminField} {...props} />
    </div>
  );
  const secret = { type: show ? "text" : "password", ...(signup ? { autoComplete: "new-password", minLength: 8 } : { autoComplete: "current-password" }) };
  return (
    <>
      <form action={action} className="mt-8 space-y-5">
        {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-3 font-medium text-error">{state.error}</p>}
        {signup && field("name", "Name", { autoComplete: "name", maxLength: 120 })}
        {signup && field("phone", <>Phone number <span className="font-normal text-muted">[optional]</span></>, { type: "tel", autoComplete: "tel", maxLength: 20, required: false })}
        {field("email", "Email", { type: "email", autoComplete: "username", maxLength: 254 })}
        {field("password", "Password", secret)}
        {signup && field("confirmPassword", "Re-enter password", secret)}
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-5 accent-[var(--brand)]" />
          Show password
        </label>
        <button type="submit" disabled={pending} className={`${adminButton} w-full`}>{signup ? (pending ? "Creating account…" : "Create account") : (pending ? "Logging in…" : "Log in")}</button>
      </form>

      {/* UI only for now. Wiring later: supabase.auth.signInWithOAuth({ provider }) with redirectTo /auth/callback. */}
      <div className="mt-6 space-y-3 border-t border-line pt-6">
        {["Google", "GitHub"].map((p) => (
          <button key={p} type="button" disabled className={`${adminButtonQuiet} w-full justify-center disabled:cursor-not-allowed disabled:opacity-50`}>
            Continue with {p} (coming soon)
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted">
        {signup ? <>Already have an account? <Link href="/login" className={link}>Log in</Link></> : <>New here? <Link href="/signup" className={link}>Create an account</Link></>}
      </p>
    </>
  );
}
