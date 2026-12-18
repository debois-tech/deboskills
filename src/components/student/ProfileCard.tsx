"use client";
import { useState } from "react";
import { ProfileForm } from "@/components/bento/ProfileForm";
import { chipClass, tileClass } from "@/components/bento/Tiles";
import { buttonClass } from "@/components/ui";

type Props = Omit<React.ComponentProps<typeof ProfileForm>, "onCancel" | "onSaved">;

/** The profile is read-only until "Edit profile" is pressed. Leaving edit mode unmounts the form, so Cancel drops whatever was typed. */
export function ProfileCard(props: Props) {
  const [mode, setMode] = useState<"view" | "edit" | "saved">("view");
  if (mode === "edit") return <ProfileForm {...props} onCancel={() => setMode("view")} onSaved={() => setMode("saved")} />;
  const { email, tags, profile } = props;
  const rows = [["Email", email], ["Phone", profile.phone], ["City", profile.city], ["State", profile.state], ["Country", profile.country]] as const;
  const interests = tags.filter((t) => profile.interestIds.includes(t.id));
  const name = profile.fullName || email;
  return (
    <div className={`${tileClass} max-w-2xl p-5 sm:p-7`}>
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-glow text-xl font-bold text-forest">{[...name][0]?.toUpperCase()}</span>
        <h2 className="display min-w-0 flex-1 break-words text-2xl">{name}</h2>
        <button type="button" onClick={() => setMode("edit")} className={`${buttonClass("secondary")} !min-h-11 !py-2 max-sm:w-full`}>Edit profile</button>
      </div>
      {mode === "saved" && <p role="status" className="mt-4 text-sm font-semibold text-brand-text">Profile saved.</p>}
      <dl className="mt-6 divide-y divide-line border-t border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-x-4 py-3 sm:grid-cols-[9rem_1fr]">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className={`min-w-0 break-words ${v ? "font-semibold" : "text-muted"}`}>{v || "Not added"}</dd>
          </div>
        ))}
        {tags.length > 0 && (
          <div className="grid gap-x-4 gap-y-2 py-3 sm:grid-cols-[9rem_1fr]">
            <dt className="text-sm text-muted">Interests</dt>
            <dd>{interests.length
              ? <ul className="flex flex-wrap gap-1.5">{interests.map((t) => <li key={t.id} className={chipClass}>{t.name}</li>)}</ul>
              : <span className="text-muted">None picked</span>}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
