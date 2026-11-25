"use client";
import { savePage } from "@/app/admin/(app)/pages/actions";
import { useAdminForm } from "./useAdminForm";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

/** Edit the text of About, Privacy Policy or Terms. */
export function PagesForm({ page }: { page: { slug: string; label: string; legal: boolean; title: string; lead: string; body: string; reviewed: boolean } }) {
  const { state, pending, onSubmit, ref } = useAdminForm(savePage);
  const e = state?.errors ?? {};
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="slug" value={page.slug} />

      <Group title="Text">
        <div className="grid gap-5">
          <div><label htmlFor="title" className={adminLabel}>Title *</label><input id="title" name="title" defaultValue={page.title} required maxLength={120} className={adminField} aria-invalid={e.title ? true : undefined} aria-describedby={e.title ? "title-err" : undefined} />{err("title")}</div>
          <div><label htmlFor="lead" className={adminLabel}>Introduction</label><textarea id="lead" name="lead" rows={2} defaultValue={page.lead} maxLength={400} className={adminField} /><p className="mt-1 text-sm text-muted">One or two sentences under the title.</p></div>
          <div>
            <label htmlFor="body" className={adminLabel}>{page.legal ? "Body" : "Our story"}</label>
            <textarea id="body" name="body" rows={page.legal ? 22 : 10} defaultValue={page.body} maxLength={20000} className={`${adminField} font-mono text-[14px]`} />
            <p className="mt-1 text-sm text-muted">
              Plain text. A blank line starts a new paragraph.
              {page.legal ? " A line starting with ## makes a section heading." : " This replaces the paragraphs under “Technology, taught by building it.” The other sections of the About page stay as they are."}
            </p>
          </div>
        </div>
      </Group>

      {page.legal && (
        <Group title="Review" hint="Until this is ticked, visitors see a notice that the text is a draft waiting for review.">
          <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="reviewed" defaultChecked={page.reviewed} className="size-5 accent-[var(--brand)]" />This text has been reviewed and approved</label>
        </Group>
      )}

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : "Save page"}</button>
      </div>
    </form>
  );
}
