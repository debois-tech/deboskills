"use client";
import { useAdminForm } from "./useAdminForm";
import { saveCertification } from "@/app/admin/(app)/catalog-actions";
import type { Certification } from "@/lib/data/types";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { ImagePicker } from "./ImagePicker";
import { RowsEditor } from "./RowsEditor";
import { CostFields, TagsField } from "./StudentFields";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

type Props = {
  tags: import("@/lib/data/types").Tag[];
  cert?: Certification;
  media: { path: string; alt: string }[];
  categories: { id: string; name: string }[];
  providers: { id: string; name: string }[];
};

const Check = ({ name, label, on, hint }: { name: string; label: string; on?: boolean; hint?: string }) => (
  <div>
    <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name={name} defaultChecked={on} className="size-5 accent-[var(--brand)]" />{label}</label>
    {hint && <p className="text-sm text-muted">{hint}</p>}
  </div>
);

/** Create or edit a certification. Exam facts are typed in by the team from the provider's official pages; nothing is prefilled. */
export function CertificationForm({ cert, media, categories, providers, tags }: Props) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveCertification);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const c = cert;
  const text = (id: string, label: string, value: string | undefined, o: { rows?: number; hint?: string; max?: number; wide?: boolean; placeholder?: string } = {}) => (
    <div className={o.wide || o.rows ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className={adminLabel}>{label}</label>
      {o.rows ? <textarea id={id} name={id} rows={o.rows} defaultValue={value} maxLength={o.max} className={adminField} {...f(id)} />
        : <input id={id} name={id} defaultValue={value} maxLength={o.max ?? 200} placeholder={o.placeholder} className={adminField} {...f(id)} />}
      {o.hint && <p className="mt-1 text-sm text-muted">{o.hint}</p>}{err(id)}
    </div>
  );

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={c?.id ?? ""} />

      <Group title="Basics">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label htmlFor="name" className={adminLabel}>Certification name *</label><input id="name" name="name" defaultValue={c?.name} required maxLength={120} className={adminField} {...f("name")} />{err("name")}</div>
          {text("slug", "Web address", c?.slug, { max: 120, hint: "Appears as /certifications/your-address. Leave blank to make it from the name." })}
          <div>
            <label htmlFor="providerId" className={adminLabel}>Provider (issuing organisation)</label>
            <select id="providerId" name="providerId" defaultValue={c?.provider?.id ?? ""} className={adminField} {...f("providerId")}>
              <option value="">No provider</option>{providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <p className="mt-1 text-sm text-muted">{providers.length === 0 ? <>No providers yet. <a href="/admin/certification-providers" target="_blank" rel="noopener" className="font-semibold text-ink underline underline-offset-4">Add one under Certification providers<span className="sr-only"> (opens in a new tab)</span></a>.</> : "The public page names this organisation as the issuer."}</p>{err("providerId")}
          </div>
          <div>
            <label htmlFor="categoryId" className={adminLabel}>Category</label>
            <select id="categoryId" name="categoryId" defaultValue={c?.categoryId ?? ""} className={adminField} {...f("categoryId")}>
              <option value="">No category</option>{categories.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>{err("categoryId")}
          </div>
          {text("summary", "Short description", c?.summary, { rows: 2, max: 400, hint: "One or two sentences, shown on cards." })}
          {text("description", "Detailed description", c?.description, { rows: 7, max: 8000, hint: "Plain text. Blank line between paragraphs." })}
          {text("skills", "Skills covered", c?.skills.join("\n"), { rows: 5, max: 4000, hint: "One per line." })}
          {text("intendedAudience", "Who it is for", c?.intendedAudience, { rows: 2, max: 2000 })}
          {text("prerequisites", "Recommended prerequisites", c?.prerequisites, { rows: 2, max: 2000 })}
        </div>
      </Group>

      <Group title="Price" hint="Free unless you tick this.">
        <CostFields paid={c?.isPaid} price={c?.price} error={e.price} />
      </Group>

      <Group title="Tags" hint="Students who picked one of these interests see this certification first.">
        <TagsField tags={tags} selected={c?.tagIds ?? []} />
      </Group>

      <Group title="Official information" hint="Copy these from the provider's own pages and re-check them when the provider changes its requirements or pricing.">
        <div className="grid gap-5 sm:grid-cols-2">
          {text("officialUrl", "Official certification page", c?.officialUrl, { max: 300, placeholder: "https://" })}
          {text("docsUrl", "Official documentation", c?.docsUrl, { max: 300, placeholder: "https://" })}
          {text("examCode", "Exam code", c?.examCode, { max: 40 })}
          {text("examDuration", "Exam duration", c?.examDuration, { max: 80 })}
          {text("examFormat", "Exam format", c?.examFormat, { max: 200 })}
          {text("officialExamFee", "Official exam fee", c?.officialExamFee, { max: 80, hint: "As the provider states it, with its currency." })}
          {text("validity", "Validity and renewal", c?.validity, { max: 200 })}
          {text("examDomains", "Exam domains", c?.examDomains.join("\n"), { rows: 5, max: 4000, hint: "One per line." })}
        </div>
      </Group>

      <Group title="What DeboSkills offers" hint="DeboSkills provides training and preparation. The provider awards the certification itself.">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <Check name="prepAvailable" label="Preparation available" on={c?.prepAvailable} />
          <Check name="examGuidance" label="Exam guidance available" on={c?.examGuidance} />
          <Check name="examFeeIncluded" label="Exam fee included" on={c?.examFeeIncluded} hint="Tick only if the exam fee or voucher is explicitly included." />
          <Check name="practiceTests" label="Practice tests included" on={c?.practiceTests} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {text("trainingDetails", "Training details", c?.trainingDetails, { rows: 4, max: 4000 })}
          {text("studyResources", "Study resources", c?.studyResources, { rows: 4, max: 4000 })}
        </div>
      </Group>

      <Group title="Questions about this certification">
        <RowsEditor name="faqs" itemLabel="Question" error={e.faqs}
          initial={(c?.faqs ?? []).map((q) => ({ question: q.question, answer: q.answer, isPublished: q.isPublished }))}
          fields={[
            { key: "question", label: "Question", kind: "text" },
            { key: "answer", label: "Answer", kind: "textarea" },
            { key: "isPublished", label: "Show on the website", kind: "checkbox" },
          ]} />
      </Group>

      <Group title="Images" hint="Pick from the media library. Use the official badge exactly as the provider supplies it.">
        <ImagePicker name="badge" legend="Badge or logo" value={c?.badgePath ?? ""} media={media} error={e.badge} />
        <ImagePicker name="banner" legend="Banner" value={c?.bannerPath ?? ""} media={media} />
      </Group>

      <Group title="Search engines" hint="Optional. Leave empty to use the name and short description.">
        <div className="grid gap-5">
          {text("seoTitle", "Page title", c?.seoTitle, { max: 70 })}
          {text("seoDescription", "Page description", c?.seoDescription, { rows: 2, max: 170 })}
        </div>
      </Group>

      <Group title="Publishing">
        <div className="max-w-xs">
          <label htmlFor="status" className={adminLabel}>Status</label>
          <select id="status" name="status" defaultValue={c?.status ?? "draft"} className={adminField}>{PROGRAM_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>
          <p className="mt-1 text-sm text-muted">Only Published certifications appear on the website.</p>
        </div>
        <Check name="isFeatured" label="Featured certification (shown first)" on={c?.isFeatured} />
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : c ? "Save changes" : "Create certification"}</button>
      </div>
    </form>
  );
}
