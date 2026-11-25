"use client";
import { saveSeo } from "@/app/admin/(app)/seo/actions";
import { ImagePicker } from "./ImagePicker";
import { useAdminForm } from "./useAdminForm";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

/** Search-engine and sharing text for one fixed page. Empty fields fall back to the page's own text. */
export function SeoForm({ seo, media }: { seo: { path: string; title: string; description: string; ogImagePath: string; noindex: boolean }; media: { path: string; alt: string }[] }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveSeo);
  const e = state?.errors ?? {};

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="path" value={seo.path} />

      <Group title="Search results" hint="Leave a field empty to use the page's own title or description.">
        <div className="grid gap-5">
          <div><label htmlFor="title" className={adminLabel}>Page title</label><input id="title" name="title" defaultValue={seo.title} maxLength={70} className={adminField} /><p className="mt-1 text-sm text-muted">Up to 70 characters. The site name is added after it.</p></div>
          <div><label htmlFor="description" className={adminLabel}>Page description</label><textarea id="description" name="description" rows={3} defaultValue={seo.description} maxLength={170} className={adminField} /><p className="mt-1 text-sm text-muted">Up to 170 characters.</p></div>
        </div>
      </Group>

      <Group title="Sharing image" hint="Shown when the page is shared. Pick from the media library.">
        <ImagePicker name="ogImage" legend="Social sharing image" value={seo.ogImagePath} media={media} error={e.ogImage} />
      </Group>

      <Group title="Indexing">
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="noindex" defaultChecked={seo.noindex} className="size-5 accent-[var(--brand)]" />Ask search engines not to list this page</label>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}
