"use client";
import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import { saveProgram, type FormState } from "@/app/admin/(app)/actions";
import { mediaUrl } from "@/lib/admin/media";
import { BATCH_LABEL, BATCH_STATUSES, DELIVERY_MODES, LEVEL_LABEL, MODE_LABEL, PROGRAM_STATUSES, SKILL_LEVELS, type Program } from "@/lib/data/types";
import { RowsEditor } from "./RowsEditor";
import { adminButton, adminField, adminLabel } from "./ui";

const modeOptions = [{ value: "", label: "Not set" }, ...DELIVERY_MODES.map((m) => ({ value: m, label: MODE_LABEL[m] }))];
const levelOptions = [{ value: "", label: "Not set" }, ...SKILL_LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))];

const Group = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <section className="border-t-2 border-ink pt-6">
    <h2 className="text-xl font-extrabold">{title}</h2>
    {hint && <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p>}
    <div className="mt-5 space-y-5">{children}</div>
  </section>
);

/** Create or edit a program. Everything saves together; modules, batches and FAQs are replaced atomically on the server. */
export function ProgramForm({ program, media: library }: { program?: Program; media: { path: string; alt: string }[] }) {
  // The picker lists the newest library images; always include the one already chosen, or saving would silently clear it.
  const media = program?.imagePath && !library.some((m) => m.path === program.imagePath) ? [{ path: program.imagePath, alt: "Current image" }, ...library] : library;
  const [state, action, pending] = useActionState<FormState, FormData>(saveProgram, undefined);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const p = program;

  return (
    <form action={action} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={p?.id ?? ""} />

      <Group title="Basics">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="title" className={adminLabel}>Title *</label>
            <input id="title" name="title" defaultValue={p?.title} required maxLength={120} className={adminField} {...f("title")} />{err("title")}
          </div>
          <div>
            <label htmlFor="slug" className={adminLabel}>Web address</label>
            <input id="slug" name="slug" defaultValue={p?.slug} maxLength={120} className={adminField} {...f("slug")} />
            <p className="mt-1 text-sm text-muted">Appears as /programs/your-address. Leave blank to make it from the title. Changing it breaks old links.</p>{err("slug")}
          </div>
          <div>
            <label htmlFor="category" className={adminLabel}>Category</label>
            <input id="category" name="category" defaultValue={p?.category} maxLength={80} className={adminField} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="summary" className={adminLabel}>Short description</label>
            <textarea id="summary" name="summary" rows={2} defaultValue={p?.summary} maxLength={400} className={adminField} />
            <p className="mt-1 text-sm text-muted">One or two sentences, shown on program cards.</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="overview" className={adminLabel}>Overview</label>
            <textarea id="overview" name="overview" rows={7} defaultValue={p?.overview} maxLength={8000} className={adminField} />
            <p className="mt-1 text-sm text-muted">Separate paragraphs with a blank line.</p>
          </div>
        </div>
      </Group>

      <Group title="Format and audience">
        <div className="grid gap-5 sm:grid-cols-3">
          <div><label htmlFor="duration" className={adminLabel}>Duration</label><input id="duration" name="duration" defaultValue={p?.duration} maxLength={60} className={adminField} placeholder="For example, 12 weeks" /></div>
          <div><label htmlFor="mode" className={adminLabel}>Format</label>
            <select id="mode" name="mode" defaultValue={p?.mode ?? ""} className={adminField} {...f("mode")}>{modeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{err("mode")}</div>
          <div><label htmlFor="level" className={adminLabel}>Level</label>
            <select id="level" name="level" defaultValue={p?.level ?? ""} className={adminField} {...f("level")}>{levelOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{err("level")}</div>
          <div className="sm:col-span-3"><label htmlFor="targetAudience" className={adminLabel}>Who it is for</label><textarea id="targetAudience" name="targetAudience" rows={2} defaultValue={p?.targetAudience} className={adminField} /></div>
          <div className="sm:col-span-3"><label htmlFor="prerequisites" className={adminLabel}>Prerequisites</label><textarea id="prerequisites" name="prerequisites" rows={2} defaultValue={p?.prerequisites} className={adminField} /></div>
          <div className="sm:col-span-3"><label htmlFor="eligibility" className={adminLabel}>Eligibility</label><textarea id="eligibility" name="eligibility" rows={2} defaultValue={p?.eligibility} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Outcomes and tools">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="outcomes" className={adminLabel}>What learners will be able to do</label><textarea id="outcomes" name="outcomes" rows={6} defaultValue={p?.outcomes.join("\n")} className={adminField} /><p className="mt-1 text-sm text-muted">One per line. Describe skills, not job promises.</p></div>
          <div><label htmlFor="tools" className={adminLabel}>Tools and technologies</label><textarea id="tools" name="tools" rows={6} defaultValue={p?.tools.join("\n")} className={adminField} /><p className="mt-1 text-sm text-muted">One per line.</p></div>
        </div>
      </Group>

      <Group title="Curriculum" hint="Modules appear in this order on the program page.">
        <RowsEditor name="modules" itemLabel="Module" error={e.modules}
          initial={(p?.modules ?? []).map((m) => ({ title: m.title, topics: m.topics.join("\n"), tools: m.tools.join("\n"), deliverable: m.deliverable }))}
          fields={[
            { key: "title", label: "Module title", kind: "text" },
            { key: "deliverable", label: "What the learner produces", kind: "text" },
            { key: "topics", label: "Topics", kind: "textarea", hint: "One per line." },
            { key: "tools", label: "Tools", kind: "textarea", hint: "One per line." },
          ]} />
      </Group>

      <Group title="Batches" hint="Upcoming and past batches. Leave a date empty if it is not decided.">
        <RowsEditor name="batches" itemLabel="Batch" error={e.batches}
          initial={(p?.batches ?? []).map((b) => ({ startDate: b.startDate ?? "", mode: b.mode ?? "", feeText: b.feeText, status: b.status }))}
          fields={[
            { key: "startDate", label: "Start date", kind: "date" },
            { key: "status", label: "Status", kind: "select", options: BATCH_STATUSES.map((s) => ({ value: s, label: BATCH_LABEL[s] })) },
            { key: "mode", label: "Format", kind: "select", options: modeOptions },
            { key: "feeText", label: "Fee for this batch (optional)", kind: "text" },
          ]} />
      </Group>

      <Group title="Fees" hint="Shown on the program page only when filled in. Leave empty to show &quot;Not published yet&quot;.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="feeText" className={adminLabel}>Fee</label><input id="feeText" name="feeText" defaultValue={p?.feeText} maxLength={120} className={adminField} /></div>
          <div><label htmlFor="feeInclusions" className={adminLabel}>What the fee includes</label><textarea id="feeInclusions" name="feeInclusions" rows={3} defaultValue={p?.feeInclusions} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Questions about this program">
        <RowsEditor name="faqs" itemLabel="Question" error={e.faqs}
          initial={(p?.faqs ?? []).map((q) => ({ question: q.question, answer: q.answer, isPublished: q.isPublished }))}
          fields={[
            { key: "question", label: "Question", kind: "text" },
            { key: "answer", label: "Answer", kind: "textarea" },
            { key: "isPublished", label: "Show on the website", kind: "checkbox" },
          ]} />
      </Group>

      <Group title="Image" hint="Pick from the media library. Wide images (16:9) look best on cards.">
        <fieldset {...f("image")}>
          <legend className="sr-only">Program image</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex min-h-11 items-center gap-3 rounded-[var(--radius)] border border-line p-3 font-semibold has-[:checked]:border-2 has-[:checked]:border-brand-text">
              <input type="radio" name="image" value="" defaultChecked={!p?.imagePath} className="size-5 accent-[var(--brand)]" />No image
            </label>
            {media.map((m) => (
              <label key={m.path} className="block rounded-[var(--radius)] border border-line p-3 has-[:checked]:border-2 has-[:checked]:border-brand-text">
                <span className="flex items-center gap-3 font-semibold"><input type="radio" name="image" value={m.path} defaultChecked={p?.imagePath === m.path} className="size-5 shrink-0 accent-[var(--brand)]" /><span className="line-clamp-2 text-sm">{m.alt}</span></span>
                <Image src={mediaUrl(m.path)} alt="" width={240} height={135} className="mt-3 aspect-video w-full rounded-[var(--radius-sm)] object-cover" />
              </label>
            ))}
          </div>
        </fieldset>
        {err("image")}
        <p className="text-sm text-muted">{media.length === 0 ? "The library is empty. " : ""}<Link href="/admin/media" className="font-semibold underline underline-offset-4">Open the media library</Link> to upload images (save this program first so you do not lose changes).</p>
      </Group>

      <Group title="Search engines" hint="Optional. Leave empty to use the title and short description.">
        <div className="grid gap-5">
          <div><label htmlFor="seoTitle" className={adminLabel}>Page title</label><input id="seoTitle" name="seoTitle" defaultValue={p?.seoTitle} maxLength={70} className={adminField} /></div>
          <div><label htmlFor="seoDescription" className={adminLabel}>Page description</label><textarea id="seoDescription" name="seoDescription" rows={2} defaultValue={p?.seoDescription} maxLength={170} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Publishing">
        <div className="max-w-xs">
          <label htmlFor="status" className={adminLabel}>Status</label>
          <select id="status" name="status" defaultValue={p?.status ?? "draft"} className={adminField}>
            {PROGRAM_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
          <p className="mt-1 text-sm text-muted">Only Published programs appear on the website. Archived programs are hidden but kept.</p>
        </div>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : p ? "Save changes" : "Create program"}</button>
      </div>
    </form>
  );
}
