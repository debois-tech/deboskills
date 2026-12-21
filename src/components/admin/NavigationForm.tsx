"use client";
import { useRef, useState } from "react";
import { saveNavigation } from "@/app/admin/(app)/navigation/actions";
import { FoldAll } from "./FoldControls";
import { Collapsible, adminButtonQuiet, adminField, adminLabel, SaveButton } from "./ui";
import { useAdminForm } from "./useAdminForm";

export type NavRowDraft = { groupLabel: string; label: string; href: string; enabled: boolean };
type Row = NavRowDraft & { _id: number };
const navBtn = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline aria-disabled:pointer-events-none aria-disabled:opacity-40";

/**
 * One menu (the header or the footer). The order of the rows is the order shown on the site: Move up and Move down change it, and nothing is
 * saved until Save. Inputs are named items[n][field] by their place in the list, so the server reads them back in the order you see.
 * Clearing every row restores the built-in default menu.
 */
export function NavigationForm({ area, initial, cta }: { area: "header" | "footer"; initial: NavRowDraft[]; cta?: { label: string; href: string } }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveNavigation);
  const e = state?.errors ?? {};
  const next = useRef(initial.length);
  const [rows, setRows] = useState<Row[]>(() => initial.map((r, i) => ({ ...r, _id: i })));
  // The folded card shows the link text; the input stays uncontrolled and this only mirrors what is typed.
  const [labels, setLabels] = useState<Record<number, string>>(() => Object.fromEntries(initial.map((r, i) => [i, r.label])));
  const fold = initial.length <= 3;
  const move = (i: number, d: -1 | 1) => setRows((rs) => { const j = i + d; if (j < 0 || j >= rs.length) return rs; const c = [...rs]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const remove = (i: number) => setRows((rs) => rs.filter((_, k) => k !== i));
  const add = () => setRows((rs) => [...rs, { _id: next.current++, groupLabel: rs.at(-1)?.groupLabel ?? "", label: "", href: "", enabled: true }]);
  const mark = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${area}-${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${area}-${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const noun = area === "header" ? "menu item" : "footer link";

  return (
    <form ref={ref} onSubmit={onSubmit} className="admin-narrow space-y-6">
      <input type="hidden" name="area" value={area} />
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      {e.items && <p role="alert" className="text-sm font-medium text-error">{e.items}</p>}

      <div data-items>
      {rows.length > 3 && <FoldAll label={`${noun}s`} />}
      <ol className="space-y-3">
        {rows.map((r, n) => (
          <li key={r._id}>
            <Collapsible itemMark defaultOpen={fold || r._id >= initial.length} className="rounded-[var(--radius)] border border-line bg-paper" summaryClass="pr-4 sm:pr-44"
              title={`${area === "header" ? "Menu item" : "Footer link"} ${n + 1}`} meta={labels[r._id]?.trim()}
              actions={<>
                <button type="button" onClick={() => move(n, -1)} aria-disabled={n === 0} className={navBtn}>Up<span className="sr-only">, {noun} {n + 1}</span></button>
                <button type="button" onClick={() => move(n, 1)} aria-disabled={n === rows.length - 1} className={navBtn}>Down<span className="sr-only">, {noun} {n + 1}</span></button>
                <button type="button" onClick={() => remove(n)} className={navBtn}>Remove<span className="sr-only"> {noun} {n + 1}</span></button>
              </>}>
              <div className="grid gap-4 sm:grid-cols-2">
                {area === "footer" && (
                  <div className="sm:col-span-2"><label htmlFor={`${area}-${r._id}-g`} className={adminLabel}>Column heading</label>
                    <input id={`${area}-${r._id}-g`} name={`items[${n}][groupLabel]`} defaultValue={r.groupLabel} maxLength={60} className={adminField} {...mark(`items.${n}.groupLabel`)} />{err(`items.${n}.groupLabel`)}</div>
                )}
                <div><label htmlFor={`${area}-${r._id}-l`} className={adminLabel}>Link text</label>
                  <input id={`${area}-${r._id}-l`} name={`items[${n}][label]`} defaultValue={r.label} onChange={(ev) => setLabels((l) => ({ ...l, [r._id]: ev.target.value }))} maxLength={60} className={adminField} {...mark(`items.${n}.label`)} />{err(`items.${n}.label`)}</div>
                <div><label htmlFor={`${area}-${r._id}-h`} className={adminLabel}>Goes to</label>
                  <input id={`${area}-${r._id}-h`} name={`items[${n}][href]`} defaultValue={r.href} maxLength={300} placeholder="/programs or https://" className={adminField} {...mark(`items.${n}.href`)} />{err(`items.${n}.href`)}</div>
                <label htmlFor={`${area}-${r._id}-e`} className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input id={`${area}-${r._id}-e`} name={`items[${n}][enabled]`} type="checkbox" defaultChecked={r.enabled} className="size-5 accent-[var(--brand)]" />Show on the website
                </label>
              </div>
            </Collapsible>
          </li>
        ))}
      </ol>
      <button type="button" onClick={add} className={`${adminButtonQuiet} mt-3`}>Add {noun}</button>
      </div>

      {area === "header" && (
        <fieldset className="rounded-[var(--radius)] border border-line p-4 sm:p-5">
          <legend className="px-1 text-sm font-semibold text-muted">Main button (shown at the right of the header)</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="ctaLabel" className={adminLabel}>Button text</label><input id="ctaLabel" name="ctaLabel" defaultValue={cta?.label} maxLength={40} className={adminField} {...mark("ctaLabel")} />{err("ctaLabel")}</div>
            <div><label htmlFor="ctaHref" className={adminLabel}>Goes to</label><input id="ctaHref" name="ctaHref" defaultValue={cta?.href} maxLength={300} placeholder="/apply" className={adminField} {...mark("ctaHref")} />{err("ctaHref")}</div>
          </div>
          <p className="mt-3 text-sm text-muted">Leave both empty to use the default Apply now button.</p>
        </fieldset>
      )}

      <div className="flex justify-center"><SaveButton pending={pending} label={`Save ${area} menu`} /></div>
    </form>
  );
}
