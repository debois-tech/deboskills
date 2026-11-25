"use client";
import { useActionState } from "react";
import { saveProgram, type FormState } from "@/app/admin/(app)/actions";
import { CERT_RELATIONSHIPS, CERT_RELATIONSHIP_LABEL, DELIVERY_MODES, LEVEL_LABEL, MODE_LABEL, PROGRAM_STATUSES, SKILL_LEVELS, type Program } from "@/lib/data/types";
import { ImagePicker } from "./ImagePicker";
import { RowsEditor } from "./RowsEditor";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

const modeOptions = [{ value: "", label: "Not set" }, ...DELIVERY_MODES.map((m) => ({ value: m, label: MODE_LABEL[m] }))];
const levelOptions = [{ value: "", label: "Not set" }, ...SKILL_LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))];

type Props = {
  program?: Program;
  media: { path: string; alt: string }[];
  categories: { id: string; name: string }[];
  certifications: { id: string; slug: string; name: string; provider: string }[];
};

/** Create or edit a program. Everything saves together; modules, FAQs and certification links are replaced atomically on the server. Batches have their own screen. */
export function ProgramForm({ program, media, categories, certifications }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProgram, undefined);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const p = program;
  const linked = new Map((p?.certifications ?? []).map((c) => [c.slug, c.relationship]));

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
            <label htmlFor="categoryId" className={adminLabel}>Category</label>
            <select id="categoryId" name="categoryId" defaultValue={p?.categoryId ?? ""} className={adminField} {...f("categoryId")}>
              <option value="">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <p className="mt-1 text-sm text-muted">{categories.length === 0 ? "No categories yet. Add some under Categories." : "Used for the filters on the programs page."}</p>{err("categoryId")}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="summary" className={adminLabel}>Short description</label>
            <textarea id="summary" name="summary" rows={2} defaultValue={p?.summary} maxLength={400} className={adminField} />
            <p className="mt-1 text-sm text-muted">One or two sentences, shown on program cards.</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="overview" className={adminLabel}>Overview</label>
            <textarea id="overview" name="overview" rows={7} defaultValue={p?.overview} maxLength={8000} className={adminField} />
            <p className="mt-1 text-sm text-muted">Plain text. Separate paragraphs with a blank line.</p>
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
          <div className="sm:col-span-3"><label htmlFor="targetAudience" className={adminLabel}>Who should join</label><textarea id="targetAudience" name="targetAudience" rows={2} defaultValue={p?.targetAudience} className={adminField} /></div>
          <div className="sm:col-span-3"><label htmlFor="prerequisites" className={adminLabel}>Prerequisites</label><textarea id="prerequisites" name="prerequisites" rows={2} defaultValue={p?.prerequisites} className={adminField} /></div>
          <div className="sm:col-span-3"><label htmlFor="eligibility" className={adminLabel}>Eligibility</label><textarea id="eligibility" name="eligibility" rows={2} defaultValue={p?.eligibility} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Outcomes, tools and projects">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="outcomes" className={adminLabel}>What learners will be able to do</label><textarea id="outcomes" name="outcomes" rows={6} defaultValue={p?.outcomes.join("\n")} className={adminField} /><p className="mt-1 text-sm text-muted">One per line. Describe skills, not job promises.</p></div>
          <div><label htmlFor="tools" className={adminLabel}>Tools and technologies</label><textarea id="tools" name="tools" rows={6} defaultValue={p?.tools.join("\n")} className={adminField} /><p className="mt-1 text-sm text-muted">One per line. These also become the technology filter.</p></div>
          <div><label htmlFor="projects" className={adminLabel}>Hands-on projects</label><textarea id="projects" name="projects" rows={5} defaultValue={p?.projects.join("\n")} className={adminField} /><p className="mt-1 text-sm text-muted">One per line.</p></div>
          <div><label htmlFor="methodology" className={adminLabel}>How the program is taught</label><textarea id="methodology" name="methodology" rows={5} defaultValue={p?.methodology} className={adminField} /><p className="mt-1 text-sm text-muted">Optional. Blank line between paragraphs.</p></div>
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

      <Group title="Fees" hint="Whole rupees. Leave the fee empty and the page says it is not published yet. Batches can override the fee on their own screen.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="feeAmount" className={adminLabel}>Fee (₹)</label><input id="feeAmount" name="feeAmount" inputMode="numeric" defaultValue={p?.feeAmount ?? ""} maxLength={12} className={adminField} {...f("feeAmount")} />{err("feeAmount")}</div>
          <div><label htmlFor="discountedFeeAmount" className={adminLabel}>Discounted fee (₹)</label><input id="discountedFeeAmount" name="discountedFeeAmount" inputMode="numeric" defaultValue={p?.discountedFeeAmount ?? ""} maxLength={12} className={adminField} {...f("discountedFeeAmount")} /><p className="mt-1 text-sm text-muted">Optional. When set, this is the price shown and the fee is struck through.</p>{err("discountedFeeAmount")}</div>
          <div><label htmlFor="registrationDeadline" className={adminLabel}>Registration deadline</label><input id="registrationDeadline" name="registrationDeadline" type="date" defaultValue={p?.registrationDeadline ?? ""} className={adminField} {...f("registrationDeadline")} />{err("registrationDeadline")}</div>
          <div><label htmlFor="installmentText" className={adminLabel}>Instalment options</label><textarea id="installmentText" name="installmentText" rows={2} defaultValue={p?.installmentText} className={adminField} /></div>
          <div><label htmlFor="feeInclusions" className={adminLabel}>What the fee includes</label><textarea id="feeInclusions" name="feeInclusions" rows={3} defaultValue={p?.feeInclusions} className={adminField} /></div>
          <div><label htmlFor="paymentInstructions" className={adminLabel}>Payment instructions</label><textarea id="paymentInstructions" name="paymentInstructions" rows={3} defaultValue={p?.paymentInstructions} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Certifications" hint="Tick the certifications this program relates to and say how. The certification itself is always issued by its provider, except a DeboSkills completion certificate.">
        {certifications.length === 0 ? <p className="text-muted">No certifications yet. Add them under Certifications first.</p> : (
          <ul className="space-y-3">
            {certifications.map((c) => (
              <li key={c.id} className="grid items-center gap-3 rounded-[var(--radius)] border border-line p-3 sm:grid-cols-[1fr_16rem]">
                <label className="flex min-h-11 items-center gap-3 font-semibold">
                  <input type="checkbox" name="cert" value={c.id} defaultChecked={linked.has(c.slug)} className="size-5 shrink-0 accent-[var(--brand)]" />
                  <span>{c.name}{c.provider && <span className="font-normal text-muted"> ({c.provider})</span>}</span>
                </label>
                <div>
                  <label htmlFor={`rel-${c.id}`} className="sr-only">How {c.name} relates to this program</label>
                  <select id={`rel-${c.id}`} name={`rel:${c.id}`} defaultValue={linked.get(c.slug) ?? "preparation"} className={`${adminField} !mt-0`}>
                    {CERT_RELATIONSHIPS.map((r) => <option key={r} value={r}>{CERT_RELATIONSHIP_LABEL[r]}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        )}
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

      <Group title="Images" hint="Pick from the media library. Save this program first if you need to upload new images, then come back.">
        <ImagePicker name="image" legend="Thumbnail (cards)" hint="Wide images (16:9) look best." value={p?.imagePath ?? ""} media={media} error={e.image} />
        <ImagePicker name="banner" legend="Banner (top of the program page)" value={p?.bannerPath ?? ""} media={media} />
        <ImagePicker name="socialImage" legend="Social sharing image" value={p?.socialImagePath ?? ""} media={media} />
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
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isFeatured" defaultChecked={p?.isFeatured} className="size-5 accent-[var(--brand)]" />Featured program (shown first on the programs page)</label>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : p ? "Save changes" : "Create program"}</button>
      </div>
    </form>
  );
}
