"use client";
import { useActionState } from "react";
import { saveProject, type ProjectState } from "@/app/admin/(app)/projects/actions";
import { PROGRAM_STATUSES, type StudentProject } from "@/lib/data/types";
import { ImagePicker } from "./ImagePicker";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

/** Create or edit a student project. */
export function ProjectForm({ project: p, programs, media }: { project?: StudentProject; programs: { id: string; title: string }[]; media: { path: string; alt: string }[] }) {
  const [state, action, pending] = useActionState<ProjectState, FormData>(saveProject, undefined);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;

  return (
    <form action={action} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={p?.id ?? ""} />

      <Group title="Project">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="title" className={adminLabel}>Title *</label><input id="title" name="title" defaultValue={p?.title} required maxLength={120} className={adminField} {...f("title")} />{err("title")}</div>
          <div><label htmlFor="team" className={adminLabel}>Student or team name</label><input id="team" name="team" defaultValue={p?.team} maxLength={160} className={adminField} /></div>
          <div className="sm:col-span-2"><label htmlFor="description" className={adminLabel}>Description</label><textarea id="description" name="description" rows={5} defaultValue={p?.description} maxLength={4000} className={adminField} /><p className="mt-1 text-sm text-muted">Plain text. Blank line between paragraphs.</p></div>
          <div><label htmlFor="technologies" className={adminLabel}>Technologies</label><textarea id="technologies" name="technologies" rows={4} defaultValue={p?.technologies.join("\n")} className={adminField} /><p className="mt-1 text-sm text-muted">One per line.</p></div>
          <div><label htmlFor="programId" className={adminLabel}>Program</label>
            <select id="programId" name="programId" defaultValue={p?.programId ?? ""} className={adminField} {...f("programId")}><option value="">None</option>{programs.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>{err("programId")}</div>
          <div><label htmlFor="repoUrl" className={adminLabel}>GitHub link</label><input id="repoUrl" name="repoUrl" defaultValue={p?.repoUrl} maxLength={300} placeholder="https://" className={adminField} {...f("repoUrl")} />{err("repoUrl")}</div>
          <div><label htmlFor="liveUrl" className={adminLabel}>Live demo link</label><input id="liveUrl" name="liveUrl" defaultValue={p?.liveUrl} maxLength={300} placeholder="https://" className={adminField} {...f("liveUrl")} />{err("liveUrl")}</div>
        </div>
      </Group>

      <Group title="Project image" hint="Pick from the media library.">
        <ImagePicker name="image" legend="Project image" value={p?.imagePath ?? ""} media={media} error={e.image} />
      </Group>

      <Group title="Publishing">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="status" className={adminLabel}>Status</label><select id="status" name="status" defaultValue={p?.status ?? "draft"} className={adminField}>{PROGRAM_STATUSES.map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select></div>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isFeatured" defaultChecked={p?.isFeatured} className="size-5 accent-[var(--brand)]" />Featured project (listed first)</label>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : p ? "Save changes" : "Create project"}</button>
      </div>
    </form>
  );
}
