"use client";
import { useActionState } from "react";
import { adminButton, adminField, adminLabel } from "@/components/admin/ui";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, undefined);
  return (
    <form action={action} className="mt-8 space-y-5">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-3 font-medium text-error">{state.error}</p>}
      <div>
        <label htmlFor="email" className={adminLabel}>Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={adminField} />
      </div>
      <div>
        <label htmlFor="password" className={adminLabel}>Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={adminField} />
      </div>
      <button type="submit" disabled={pending} className={`${adminButton} w-full`}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
