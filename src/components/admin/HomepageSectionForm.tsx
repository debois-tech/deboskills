"use client";
import { saveSection } from "@/app/admin/(app)/homepage/actions";
import { FIELDS, HOME_SECTION_LABEL, IMAGE_KEYS, type HomeSection } from "@/lib/home-sections";
import { ImagePicker } from "./ImagePicker";
import { RowsEditor } from "./RowsEditor";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";
import { useAdminForm } from "./useAdminForm";

/** Edit one homepage section (saved to the draft). Only the fields that section owns are shown. Empty text falls back to the default copy. */
export function HomepageSectionForm({ section: s, items, media }: { section: HomeSection; items: { id: string; title: string }[]; media: { path: string; alt: string }[] }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveSection);
  const e = state?.errors ?? {};
  const own = new Set<string>(FIELDS[s.key]);
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const c = s.content;
  const cta = (which: "primary" | "secondary", title: string) => (
    <Group title={title} hint="Leave both empty to use the default button. The address is a site path like /programs or a full https:// address.">
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor={`${which}Label`} className={adminLabel}>Button label</label><input id={`${which}Label`} name={`${which}Label`} defaultValue={c[which].label} maxLength={40} className={adminField} {...f(`${which}Label`)} />{err(`${which}Label`)}</div>
        <div><label htmlFor={`${which}Href`} className={adminLabel}>Goes to</label><input id={`${which}Href`} name={`${which}Href`} defaultValue={c[which].href} maxLength={300} className={adminField} {...f(`${which}Href`)} />{err(`${which}Href`)}</div>
      </div>
    </Group>
  );
  const picked = new Map(c.ids.map((id, i) => [id, i + 1]));

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="key" value={s.key} />

      {(own.has("title") || own.has("lead")) && (
        <Group title="Heading" hint="Leave a field empty to use the default text.">
          <div className="grid gap-5">
            {own.has("title") && <div><label htmlFor="title" className={adminLabel}>Heading</label><input id="title" name="title" defaultValue={c.title} maxLength={120} className={adminField} {...f("title")} />{err("title")}</div>}
            {own.has("lead") && <div><label htmlFor="lead" className={adminLabel}>{s.key === "hero" ? "Description" : "Short text under the heading"}</label><textarea id="lead" name="lead" rows={3} defaultValue={c.lead} maxLength={400} className={adminField} {...f("lead")} />{err("lead")}</div>}
          </div>
        </Group>
      )}

      {own.has("body") && (
        <Group title="Text" hint="Plain text. Leave a blank line between paragraphs.">
          <textarea id="body" name="body" aria-label="About text" rows={8} defaultValue={c.body.join("\n\n")} maxLength={9000} className={adminField} />
        </Group>
      )}

      {own.has("primary") && cta("primary", s.key === "about" ? "Button" : "Main button")}
      {own.has("secondary") && cta("secondary", "Second button")}

      {own.has("metrics") && (
        <Group title="Metrics" hint="Only enter genuine, verified figures. With no metrics the section is left out of the page.">
          <RowsEditor name="metrics" itemLabel="Metric" error={e.metrics}
            initial={c.metrics.map((m) => ({ label: m.label, value: m.value, description: m.description }))}
            fields={[{ key: "label", label: "Title (for example Students trained)", kind: "text" }, { key: "value", label: "Value", kind: "text" }, { key: "description", label: "Description (optional)", kind: "text" }]} />
        </Group>
      )}

      {own.has("steps") && (
        <Group title="Steps" hint="The order here is the order shown. Three to five steps fit on one row.">
          <RowsEditor name="steps" itemLabel="Step" error={e.steps}
            initial={c.steps.map((x) => ({ name: x.name, body: x.body }))}
            fields={[{ key: "name", label: "Name", kind: "text" }, { key: "body", label: "Description", kind: "textarea" }]} />
        </Group>
      )}

      {own.has("ids") && (
        <Group title="Items shown" hint="Tick the items to show and number them in the order you want. With nothing ticked the section shows its featured items. Only published items are listed; an item that is unpublished later is skipped.">
          {items.length === 0 ? <p className="text-muted">Nothing is published yet, so this section is left out of the page for now.</p> : (
            <fieldset aria-invalid={e.pick ? true : undefined}>
              <legend className="sr-only">Items to show in {HOME_SECTION_LABEL[s.key]}</legend>
              <ul className="space-y-2">
                {items.map((it) => (
                  <li key={it.id} className="flex flex-wrap items-center gap-3 rounded-[var(--radius-sm)] border border-line px-3 py-2">
                    <label className="flex min-h-11 flex-1 items-center gap-3 font-semibold"><input type="checkbox" name="pick" value={it.id} defaultChecked={picked.has(it.id)} className="size-5 shrink-0 accent-[var(--brand)]" />{it.title}</label>
                    <label className="flex items-center gap-2 text-sm text-muted">Order<input type="number" inputMode="numeric" min={1} max={99} name={`order:${it.id}`} defaultValue={picked.get(it.id) ?? ""} aria-label={`Order of ${it.title}`} className={`${adminField} !mt-0 w-20`} /></label>
                  </li>
                ))}
              </ul>
              {e.pick && <p className="mt-2 text-sm font-medium text-error">{e.pick}</p>}
            </fieldset>
          )}
        </Group>
      )}

      {IMAGE_KEYS.includes(s.key) && (
        <Group title="Image" hint={s.key === "hero" ? "Optional. Shown instead of the learning-path diagram. Pick from the media library." : "Optional. Pick from the media library."}>
          <ImagePicker name="image" legend="Section image" value={s.imagePath} media={media} error={e.image} />
        </Group>
      )}

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : "Save to draft"}</button>
        <span className="ml-4 text-sm text-muted">Saving does not change the live homepage.</span>
      </div>
    </form>
  );
}
