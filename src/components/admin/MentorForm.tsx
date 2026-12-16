"use client";
import { useAdminForm } from "./useAdminForm";
import { saveMentor } from "@/app/admin/(app)/mentors/actions";
import { PROGRAM_STATUSES, type Mentor } from "@/lib/data/types";
import { ImagePicker } from "./ImagePicker";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

/** Create or edit a mentor. The programs they teach are ticked here (one place to edit the link). */
export function MentorForm({ mentor: m, programs, media }: { mentor?: Mentor; programs: { id: string; title: string }[]; media: { path: string; alt: string }[] }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveMentor);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={m?.id ?? ""} />

      <Group title="Profile">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="name" className={adminLabel}>Name *</label><input id="name" name="name" defaultValue={m?.name} required maxLength={100} className={adminField} {...f("name")} />{err("name")}</div>
          <div><label htmlFor="designation" className={adminLabel}>Designation</label><input id="designation" name="designation" defaultValue={m?.designation} maxLength={160} className={adminField} /></div>
          <div className="sm:col-span-2"><label htmlFor="bio" className={adminLabel}>Biography</label><textarea id="bio" name="bio" rows={5} defaultValue={m?.bio} maxLength={4000} className={adminField} /><p className="mt-1 text-sm text-muted">Plain text. Blank line between paragraphs.</p></div>
          <div><label htmlFor="expertise" className={adminLabel}>Expertise</label><textarea id="expertise" name="expertise" rows={4} defaultValue={m?.expertise.join("\n")} className={adminField} /><p className="mt-1 text-sm text-muted">One area per line.</p></div>
          <div><label htmlFor="experience" className={adminLabel}>Professional experience</label><textarea id="experience" name="experience" rows={4} defaultValue={m?.experience} maxLength={2000} className={adminField} /></div>
          <div className="sm:col-span-2"><label htmlFor="linkedinUrl" className={adminLabel}>LinkedIn</label><input id="linkedinUrl" name="linkedinUrl" defaultValue={m?.linkedinUrl} maxLength={300} placeholder="https://" className={adminField} {...f("linkedinUrl")} />{err("linkedinUrl")}</div>
          <div><label htmlFor="githubUrl" className={adminLabel}>GitHub</label><input id="githubUrl" name="githubUrl" defaultValue={m?.githubUrl} maxLength={300} placeholder="https://" className={adminField} {...f("githubUrl")} />{err("githubUrl")}</div>
          <div><label htmlFor="websiteUrl" className={adminLabel}>Website or other link</label><input id="websiteUrl" name="websiteUrl" defaultValue={m?.websiteUrl} maxLength={300} placeholder="https://" className={adminField} {...f("websiteUrl")} />{err("websiteUrl")}</div>
        </div>
      </Group>

      <Group title="Photograph" hint="Pick from the media library.">
        <ImagePicker name="photo" legend="Profile photograph" value={m?.photoPath ?? ""} media={media} error={e.photo} />
      </Group>

      <Group title="Programs taught" hint="The mentor appears on each ticked program's page, once the mentor and the program are both published.">
        {programs.length === 0 ? <p className="text-muted">No programs exist yet.</p> : (
          <fieldset>
            <legend className="sr-only">Programs this mentor teaches</legend>
            <ul className="grid gap-2 sm:grid-cols-2">
              {programs.map((p) => (
                <li key={p.id}><label className="flex min-h-11 items-center gap-3 rounded-[var(--radius-sm)] border border-line px-3 py-2"><input type="checkbox" name="programIds" value={p.id} defaultChecked={m?.programIds.includes(p.id)} className="size-5 shrink-0 accent-[var(--brand)]" />{p.title}</label></li>
              ))}
            </ul>
          </fieldset>
        )}
      </Group>

      <Group title="Publishing">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="status" className={adminLabel}>Status</label><select id="status" name="status" defaultValue={m?.status ?? "draft"} className={adminField}>{PROGRAM_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></div>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isFeatured" defaultChecked={m?.isFeatured} className="size-5 accent-[var(--brand)]" />Featured mentor (listed first)</label>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : m ? "Save changes" : "Create mentor"}</button>
      </div>
    </form>
  );
}
