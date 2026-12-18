"use client";
import { useActionState } from "react";
import { adminField, adminLabel } from "@/components/admin/ui";
import { tileClass } from "./Tiles";
import { buttonClass } from "@/components/ui";
import type { Tag } from "@/lib/data/types";
import { saveProfile, type ActionState } from "@/lib/student/actions";

export function ProfileForm({ email, tags, profile, onCancel, onSaved }: {
  email: string; tags: Tag[];
  profile: { fullName: string; phone: string; city: string; state: string; country: string; interestIds: string[] };
  onCancel: () => void; onSaved: () => void;
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const res = await saveProfile(prev, fd);
    if (res?.notice) onSaved();
    return res;
  }, undefined);
  const field = (name: string, label: string, value: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={adminLabel}>{label}<input name={name} defaultValue={state?.values?.[name] ?? value} maxLength={120} className={`${adminField} font-normal`} {...props} /></label>
  );
  return (
    <form action={action} className={`${tileClass} max-w-2xl p-5 sm:p-7`}>
      <h2 className="display text-2xl">Edit profile</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {field("full_name", "Name", profile.fullName, { required: true, autoComplete: "name", autoFocus: true })}
        {field("phone", "Phone (optional)", profile.phone, { type: "tel", autoComplete: "tel", maxLength: 20 })}
        <label className={`${adminLabel} sm:col-span-2`}>Email <span className="font-normal text-muted">(cannot be changed here)</span><input value={email} readOnly className={`${adminField} font-normal text-muted`} /></label>
        {field("city", "City", profile.city, { autoComplete: "address-level2" })}
        {field("state", "State", profile.state, { autoComplete: "address-level1" })}
        {field("country", "Country", profile.country, { autoComplete: "country-name" })}
      </div>
      {tags.length > 0 && (
        <fieldset className="mt-6">
          <legend className="text-sm font-semibold">Interests <span className="font-normal text-muted">(pick at least {Math.min(3, tags.length)})</span></legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {tags.map((t) => (
              <label key={t.id} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong px-4 text-sm font-semibold has-checked:border-transparent has-checked:bg-glow has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#4aae5e]">
                <input type="checkbox" name="interest_ids" value={t.id} defaultChecked={(state?.picked ?? profile.interestIds).includes(t.id)} className="sr-only" />{t.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {state?.error && <p role="alert" className="mt-5 rounded-[var(--radius)] border border-error bg-[var(--error-bg)] p-3 text-sm font-medium text-error">{state.error}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className={`${buttonClass()} !min-h-11 !py-2 max-sm:flex-1`}>{pending ? "Saving…" : "Save"}</button>
        <button type="button" disabled={pending} onClick={onCancel} className={`${buttonClass("secondary")} !min-h-11 !py-2 max-sm:flex-1`}>Cancel</button>
      </div>
    </form>
  );
}
