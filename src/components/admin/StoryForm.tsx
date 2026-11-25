"use client";
import { useActionState } from "react";
import { saveStory, type StoryState } from "@/app/admin/(app)/testimonials/actions";
import { PROGRAM_STATUSES, type Story } from "@/lib/data/types";
import { ImagePicker } from "./ImagePicker";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

/** Create or edit a student story: a written quote, a video link, or both. */
export function StoryForm({ story: s, programs, batches, media }: {
  story?: Story; programs: { id: string; title: string }[]; batches: { id: string; label: string }[]; media: { path: string; alt: string }[];
}) {
  const [state, action, pending] = useActionState<StoryState, FormData>(saveStory, undefined);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;

  return (
    <form action={action} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={s?.id ?? ""} />

      <Group title="Story" hint="Add a written quote, a video link, or both. A published story needs at least one.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="studentName" className={adminLabel}>Student name *</label><input id="studentName" name="studentName" defaultValue={s?.studentName} required maxLength={100} className={adminField} {...f("studentName")} />{err("studentName")}</div>
          <div><label htmlFor="achievement" className={adminLabel}>Achievement or learning outcome</label><input id="achievement" name="achievement" defaultValue={s?.achievement} maxLength={500} className={adminField} /></div>
          <div className="sm:col-span-2"><label htmlFor="quote" className={adminLabel}>Written quote</label><textarea id="quote" name="quote" rows={5} defaultValue={s?.quote} maxLength={2000} className={adminField} {...f("quote")} />{err("quote")}</div>
          <div className="sm:col-span-2"><label htmlFor="videoUrl" className={adminLabel}>Video link</label><input id="videoUrl" name="videoUrl" defaultValue={s?.videoUrl} maxLength={300} placeholder="https://" className={adminField} {...f("videoUrl")} /><p className="mt-1 text-sm text-muted">Shown as a link to the video, not embedded.</p>{err("videoUrl")}</div>
        </div>
      </Group>

      <Group title="Program and batch" hint="Optional. The story also appears on that program's page once published.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="programId" className={adminLabel}>Program</label>
            <select id="programId" name="programId" defaultValue={s?.programId ?? ""} className={adminField} {...f("programId")}><option value="">None</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>{err("programId")}</div>
          <div><label htmlFor="batchId" className={adminLabel}>Batch</label>
            <select id="batchId" name="batchId" defaultValue={s?.batchId ?? ""} className={adminField} {...f("batchId")}><option value="">None</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select>
            <p className="mt-1 text-sm text-muted">Must be a batch of the chosen program.</p>{err("batchId")}</div>
        </div>
      </Group>

      <Group title="Photograph" hint="Pick from the media library.">
        <ImagePicker name="photo" legend="Student photograph" value={s?.photoPath ?? ""} media={media} error={e.photo} />
      </Group>

      <Group title="Publishing">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="status" className={adminLabel}>Status</label><select id="status" name="status" defaultValue={s?.status ?? "draft"} className={adminField}>{PROGRAM_STATUSES.map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select></div>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isFeatured" defaultChecked={s?.isFeatured} className="size-5 accent-[var(--brand)]" />Featured story (listed first)</label>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : s ? "Save changes" : "Create story"}</button>
      </div>
    </form>
  );
}
