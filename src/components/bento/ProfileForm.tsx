"use client";
import { useActionState } from "react";
import { adminField, adminLabel } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui";
import type { Tag } from "@/lib/data/types";
import { saveProfile } from "@/lib/student/actions";

export function ProfileForm({ email, tags, profile }: {
  email: string; tags: Tag[];
  profile: { fullName: string; phone: string; city: string; state: string; country: string; interestIds: string[] };
}) {
  const [state, action, pending] = useActionState(saveProfile, undefined);
  const field = (name: string, label: string, value: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={adminLabel}>{label}<input name={name} defaultValue={state?.values?.[name] ?? value} maxLength={120} className={`${adminField} font-normal`} {...props} /></label>
  );
  return (
    <form action={action} className="mt-5 space-y-4">
      {field("full_name", "Name", profile.fullName, { required: true, autoComplete: "name" })}
      <label className={adminLabel}>Email<input value={email} readOnly className={`${adminField} font-normal text-muted`} /></label>
      {field("phone", "Phone (optional)", profile.phone, { type: "tel", autoComplete: "tel", maxLength: 20 })}
      {field("city", "City", profile.city, { autoComplete: "address-level2" })}
      {field("state", "State", profile.state, { autoComplete: "address-level1" })}
      {field("country", "Country", profile.country, { autoComplete: "country-name" })}
      {tags.length > 0 && (
        <fieldset id="interests" className="scroll-mt-24">
          <legend className="text-sm font-semibold">Interests</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {tags.map((t) => (
              <label key={t.id} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong px-4 text-sm font-semibold has-checked:border-transparent has-checked:bg-glow has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#4aae5e]">
                <input type="checkbox" name="interest_ids" value={t.id} defaultChecked={(state?.picked ?? profile.interestIds).includes(t.id)} className="sr-only" />{t.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid gap-2">
        {["LinkedIn", "GitHub"].map((p) => (
          <button key={p} type="button" disabled className={`${buttonClass("secondary")} cursor-not-allowed opacity-50`}>Connect {p} (coming soon)</button>
        ))}
      </div>
      {state?.error && <p role="alert" className="text-sm font-medium text-error">{state.error}</p>}
      {state?.notice && <p role="status" className="text-sm font-semibold text-brand-text">{state.notice}</p>}
      <button type="submit" disabled={pending} className={`${buttonClass()} w-full`}>{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
