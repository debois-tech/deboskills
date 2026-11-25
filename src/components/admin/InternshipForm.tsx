"use client";
import { useActionState } from "react";
import { saveInternship, type InternshipState } from "@/app/admin/(app)/internships/actions";
import { DELIVERY_MODES, INTERNSHIP_PHASES, INTERNSHIP_PHASE_LABEL, MODE_LABEL, PROGRAM_STATUSES, type Internship } from "@/lib/data/types";
import { RowsEditor } from "./RowsEditor";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

const modeOptions = [{ value: "", label: "Not set" }, ...DELIVERY_MODES.map((m) => ({ value: m, label: MODE_LABEL[m] }))];

/** Create or edit an internship. Plain text only; one item per line where a list is asked for. */
export function InternshipForm({ internship: i }: { internship?: Internship }) {
  const [state, action, pending] = useActionState<InternshipState, FormData>(saveInternship, undefined);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const area = (id: string, label: string, value: string | undefined, rows: number, hint?: string) => (
    <div className="sm:col-span-2"><label htmlFor={id} className={adminLabel}>{label}</label><textarea id={id} name={id} rows={rows} defaultValue={value} className={adminField} />{hint && <p className="mt-1 text-sm text-muted">{hint}</p>}</div>
  );

  return (
    <form action={action} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={i?.id ?? ""} />

      <Group title="Basics">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label htmlFor="title" className={adminLabel}>Title *</label><input id="title" name="title" defaultValue={i?.title} required maxLength={120} className={adminField} {...f("title")} />{err("title")}</div>
          <div><label htmlFor="slug" className={adminLabel}>Web address</label><input id="slug" name="slug" defaultValue={i?.slug} maxLength={120} className={adminField} {...f("slug")} /><p className="mt-1 text-sm text-muted">Appears as /internships/your-address. Leave blank to make it from the title.</p>{err("slug")}</div>
          <div><label htmlFor="domain" className={adminLabel}>Domain</label><input id="domain" name="domain" defaultValue={i?.domain} maxLength={80} className={adminField} placeholder="For example, Cloud and DevOps" /></div>
          <div><label htmlFor="duration" className={adminLabel}>Duration</label><input id="duration" name="duration" defaultValue={i?.duration} maxLength={60} className={adminField} /></div>
          <div><label htmlFor="mode" className={adminLabel}>Mode</label><select id="mode" name="mode" defaultValue={i?.mode ?? ""} className={adminField} {...f("mode")}>{modeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{err("mode")}</div>
          {area("summary", "Short description", i?.summary, 2, "One or two sentences, shown on cards.")}
          {area("description", "Overview", i?.description, 7, "Plain text. Blank line between paragraphs.")}
          {area("eligibility", "Eligibility", i?.eligibility, 2)}
        </div>
      </Group>

      <Group title="The work">
        <div className="grid gap-5 sm:grid-cols-2">
          {area("responsibilities", "What the intern works on", i?.responsibilities.join("\n"), 5, "One per line.")}
          {area("projects", "Projects and tasks", i?.projects.join("\n"), 4, "One per line.")}
          {area("skills", "Skills required", i?.skills.join("\n"), 4, "One per line.")}
          {area("outcomes", "Learning outcomes", i?.outcomes.join("\n"), 4, "One per line. Describe skills, not job promises.")}
          {area("structure", "Internship structure", i?.structure, 4)}
          {area("applicationProcess", "How applying works", i?.applicationProcess, 4, "Write only what the team has decided.")}
        </div>
      </Group>

      <Group title="Questions about this internship">
        <RowsEditor name="faqs" itemLabel="Question" error={e.faqs}
          initial={(i?.faqs ?? []).map((q) => ({ question: q.question, answer: q.answer, isPublished: q.isPublished }))}
          fields={[{ key: "question", label: "Question", kind: "text" }, { key: "answer", label: "Answer", kind: "textarea" }, { key: "isPublished", label: "Show on the website", kind: "checkbox" }]} />
      </Group>

      <Group title="Search engines" hint="Optional. Leave empty to use the title and short description.">
        <div className="grid gap-5">
          <div><label htmlFor="seoTitle" className={adminLabel}>Page title</label><input id="seoTitle" name="seoTitle" defaultValue={i?.seoTitle} maxLength={70} className={adminField} /></div>
          <div><label htmlFor="seoDescription" className={adminLabel}>Page description</label><textarea id="seoDescription" name="seoDescription" rows={2} defaultValue={i?.seoDescription} maxLength={170} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Publishing and applications" hint="Publishing decides whether the page is on the website. The phase decides whether people can apply: only Applications open, before the deadline, takes applications.">
        <div className="grid gap-5 sm:grid-cols-3">
          <div><label htmlFor="status" className={adminLabel}>Status</label><select id="status" name="status" defaultValue={i?.status ?? "draft"} className={adminField}>{PROGRAM_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></div>
          <div><label htmlFor="phase" className={adminLabel}>Phase</label><select id="phase" name="phase" defaultValue={i?.phase ?? "upcoming"} className={adminField}>{INTERNSHIP_PHASES.map((p) => <option key={p} value={p}>{INTERNSHIP_PHASE_LABEL[p]}</option>)}</select></div>
          <div><label htmlFor="applicationDeadline" className={adminLabel}>Application deadline</label><input id="applicationDeadline" name="applicationDeadline" type="date" defaultValue={i?.applicationDeadline ?? ""} className={adminField} {...f("applicationDeadline")} />{err("applicationDeadline")}</div>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isFeatured" defaultChecked={i?.isFeatured} className="size-5 accent-[var(--brand)]" />Featured internship</label>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : i ? "Save changes" : "Create internship"}</button>
      </div>
    </form>
  );
}
