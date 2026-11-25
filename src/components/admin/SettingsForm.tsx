"use client";
import { saveSettings } from "@/app/admin/(app)/settings/actions";
import type { SiteSettings } from "@/lib/site-settings";
import { ImagePicker } from "./ImagePicker";
import { RowsEditor } from "./RowsEditor";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";
import { useAdminForm } from "./useAdminForm";

/** Contact details, social links, logo and tagline. `stored` holds what the database has; empty fields use the environment value on the site. */
export function SettingsForm({ stored, media }: { stored: SiteSettings; media: { path: string; alt: string }[] }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveSettings);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}

      <Group title="Contact details" hint="Shown on the Contact page and in the footer. A field left empty is hidden unless the environment supplies a value.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="email" className={adminLabel}>Email</label><input id="email" name="email" type="email" defaultValue={stored.email} maxLength={254} className={adminField} {...f("email")} />{err("email")}</div>
          <div><label htmlFor="phone" className={adminLabel}>Phone</label><input id="phone" name="phone" type="tel" defaultValue={stored.phone} maxLength={30} className={adminField} {...f("phone")} />{err("phone")}</div>
          <div className="sm:col-span-2"><label htmlFor="address" className={adminLabel}>Address</label><textarea id="address" name="address" rows={3} defaultValue={stored.address} maxLength={300} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Social media" hint="Each link needs a name (for example LinkedIn) and a full web address starting with https://.">
        <RowsEditor name="social" itemLabel="Link" error={e.social}
          initial={stored.social.map((s) => ({ label: s.label, url: s.url }))}
          fields={[{ key: "label", label: "Name", kind: "text" }, { key: "url", label: "Web address (https://)", kind: "text" }]} />
      </Group>

      <Group title="Logo and tagline" hint="The logo replaces the built-in DeboSkills mark in the header. The tagline is the large faint line at the bottom of every page.">
        <ImagePicker name="logo" legend="Logo" value={stored.logoPath} media={media} error={e.logo} />
        <div><label htmlFor="tagline" className={adminLabel}>Tagline</label><input id="tagline" name="tagline" defaultValue={stored.tagline} maxLength={100} className={adminField} /></div>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : "Save settings"}</button>
      </div>
    </form>
  );
}
