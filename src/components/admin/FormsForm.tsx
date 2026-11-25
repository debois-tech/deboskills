"use client";
import { saveFormSettings } from "@/app/admin/(app)/forms/actions";
import { useAdminForm } from "./useAdminForm";
import { adminButton, adminField, adminLabel } from "./ui";

/** Settings for one public form. Each form on the page is its own small form, so one save never touches the others. */
export function FormsForm({ form: f }: { form: { key: string; label: string; note: string; isEnabled: boolean; confirmationMessage: string; notifyEmails: string[] } }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveFormSettings);
  const e = state?.errors ?? {};
  const id = (k: string) => `${f.key}-${k}`;

  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-5">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="formKey" value={f.key} />
      <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isEnabled" defaultChecked={f.isEnabled} className="size-5 accent-[var(--brand)]" />Accepting submissions</label>
      <div>
        <label htmlFor={id("confirmationMessage")} className={adminLabel}>Confirmation message</label>
        <textarea id={id("confirmationMessage")} name="confirmationMessage" rows={3} defaultValue={f.confirmationMessage} maxLength={500} className={adminField} />
        <p className="mt-1 text-sm text-muted">Plain text shown to the visitor after a successful send, under the standard thank-you. Leave empty to show only the standard thank-you.</p>
      </div>
      <div>
        <label htmlFor={id("notifyEmails")} className={adminLabel}>Who is emailed about each submission</label>
        <textarea id={id("notifyEmails")} name="notifyEmails" rows={3} defaultValue={f.notifyEmails.join("\n")} className={adminField} aria-invalid={e.notifyEmails ? true : undefined} aria-describedby={e.notifyEmails ? id("notifyEmails-err") : undefined} />
        <p className="mt-1 text-sm text-muted">One address per line, up to 5. Leave empty to use the address set for the whole site on the server.</p>
        {e.notifyEmails && <p id={id("notifyEmails-err")} className="mt-1 text-sm font-medium text-error">{e.notifyEmails}</p>}
      </div>
      <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : `Save ${f.label.toLowerCase()}`}</button>
    </form>
  );
}
