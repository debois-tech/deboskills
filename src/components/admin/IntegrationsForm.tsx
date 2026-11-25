"use client";
import { saveIntegrations } from "@/app/admin/(app)/integrations/actions";
import type { SiteSettings } from "@/lib/site-settings";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";
import { useAdminForm } from "./useAdminForm";

/** Analytics ID and the WhatsApp button. Identifiers only: nothing secret is ever stored here. */
export function IntegrationsForm({ stored }: { stored: SiteSettings }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveIntegrations);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-3xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}

      <Group title="Analytics" hint="Page views and the whitelisted events (no personal data) go to Google Analytics 4 once an ID is set.">
        <div><label htmlFor="gaId" className={adminLabel}>Google Analytics measurement ID</label><input id="gaId" name="gaId" defaultValue={stored.gaId} maxLength={30} placeholder="G-XXXXXXXXXX" className={adminField} {...f("gaId")} />{err("gaId")}</div>
      </Group>

      <Group title="WhatsApp button" hint="The floating chat button shows only while a number is set and the switch is on.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="whatsappNumber" className={adminLabel}>WhatsApp number</label><input id="whatsappNumber" name="whatsappNumber" inputMode="tel" defaultValue={stored.whatsappNumber} maxLength={30} placeholder="919876543210" className={adminField} {...f("whatsappNumber")} /><p className="mt-1 text-sm text-muted">With the country code, digits only.</p>{err("whatsappNumber")}</div>
          <div className="sm:col-span-2"><label htmlFor="whatsappMessage" className={adminLabel}>Opening message</label><textarea id="whatsappMessage" name="whatsappMessage" rows={2} defaultValue={stored.whatsappMessage} maxLength={300} className={adminField} /><p className="mt-1 text-sm text-muted">What the visitor&apos;s chat starts with. Leave empty for the default.</p></div>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="whatsappEnabled" defaultChecked={stored.whatsappEnabled} className="size-5 accent-[var(--brand)]" />Show the WhatsApp button</label>
      </Group>

      <p role="note" className="rounded-[var(--radius)] border border-line-strong p-4 text-[15px]">
        <strong>Keys and secrets are not stored here.</strong> The email service key and the database keys stay in the server&apos;s environment variables. This page holds public identifiers only, because the website reads them without signing in.
      </p>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : "Save integrations"}</button>
      </div>
    </form>
  );
}
