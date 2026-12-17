"use client";
import { grantAccess } from "@/app/admin/(app)/student-actions";
import { adminButton, adminField, adminLabel } from "./ui";
import { useAdminForm } from "./useAdminForm";

type Props = { email?: string; programs: { id: string; title: string }[]; certs: { id: string; name: string }[]; events: { id: string; title: string }[] };

/** Give access by hand. A rejected submit keeps what was typed; the page re-keys this after a successful one, which empties it. */
export function GrantAccessForm({ email, programs, certs, events }: Props) {
  const { state, pending, onSubmit, ref } = useAdminForm(grantAccess);
  return (
    <form ref={ref} onSubmit={onSubmit} className="grid max-w-4xl items-end gap-3 rounded-[var(--radius-lg)] border border-line bg-wash p-5 md:grid-cols-[1.2fr_1.2fr_0.7fr_auto]">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border border-error bg-[var(--error-bg)] px-4 py-3 text-[15px] font-medium text-error md:col-span-4">{state.error}</p>}
      <label className={adminLabel}>Student email<input name="email" type="email" required defaultValue={email} className={`${adminField} font-normal`} /></label>
      <label className={adminLabel}>Give access to
        <select name="target" required defaultValue="" className={`${adminField} font-normal`}>
          <option value="" disabled>Choose</option>
          <optgroup label="Programs">{programs.map((p) => <option key={p.id} value={`program:${p.id}`}>{p.title}</option>)}</optgroup>
          <optgroup label="Certifications">{certs.map((c) => <option key={c.id} value={`certification:${c.id}`}>{c.name}</option>)}</optgroup>
          <optgroup label="Event tickets">{events.map((e) => <option key={e.id} value={`event:${e.id}`}>{e.title}</option>)}</optgroup>
        </select>
      </label>
      <label className={adminLabel}>Amount paid (₹)<input name="amount" inputMode="numeric" className={`${adminField} font-normal`} /></label>
      <button type="submit" disabled={pending} className={adminButton}>{pending ? "Giving access…" : "Give access"}</button>
    </form>
  );
}
