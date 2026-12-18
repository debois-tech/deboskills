"use client";
import { useRef, useState } from "react";
import { adminButtonQuiet, adminField, adminLabel } from "./ui";

export type RowField = {
  key: string; label: string; kind: "text" | "textarea" | "date" | "select" | "checkbox" | "hidden"; hint?: string;
  options?: { value: string; label: string }[];
};
type Row = { _id: number; values: Record<string, string | boolean> };

/**
 * A list of repeated groups of fields (curriculum modules, batches, FAQs). Inputs are named `name[id][key]`, which the server reads back in
 * order with readRows(). Add and remove only change the page; nothing is saved until the surrounding form is submitted.
 */
export function RowsEditor({ name, itemLabel, fields, initial, error }: {
  name: string; itemLabel: string; fields: RowField[]; initial: Record<string, string | boolean>[]; error?: string;
}) {
  const next = useRef(initial.length);
  const [rows, setRows] = useState<Row[]>(() => initial.map((values, i) => ({ _id: i, values })));
  const add = () => setRows((r) => [...r, { _id: next.current++, values: {} }]);
  const remove = (id: number) => setRows((r) => r.filter((x) => x._id !== id));

  return (
    <div>
      {error && <p role="alert" className="mb-3 text-sm font-medium text-error">{error}</p>}
      <ol className="space-y-4">
        {rows.map((r, n) => (
          <li key={r._id}>
            <fieldset className="rounded-[var(--radius)] border border-line p-4 sm:p-5">
              <legend className="px-1 text-sm font-semibold text-muted">{itemLabel} {n + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map((f) => {
                  const id = `${name}-${r._id}-${f.key}`, fname = `${name}[${r._id}][${f.key}]`, v = r.values[f.key];
                  const wide = f.kind === "textarea" ? "sm:col-span-2" : "";
                  if (f.kind === "hidden") return <input key={f.key} type="hidden" name={fname} value={String(v ?? "")} />;
                  if (f.kind === "checkbox") return (
                    <label key={f.key} htmlFor={id} className={`flex min-h-11 items-center gap-3 text-sm font-semibold ${wide}`}>
                      <input id={id} name={fname} type="checkbox" defaultChecked={v === undefined ? true : v === true} className="size-5 accent-[var(--brand)]" />{f.label}
                    </label>
                  );
                  return (
                    <div key={f.key} className={wide}>
                      <label htmlFor={id} className={adminLabel}>{f.label}</label>
                      {f.kind === "textarea" ? <textarea id={id} name={fname} rows={4} defaultValue={String(v ?? "")} className={adminField} />
                        : f.kind === "select" ? (
                          <select id={id} name={fname} defaultValue={String(v ?? "")} className={adminField}>
                            {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        ) : <input id={id} name={fname} type={f.kind === "date" ? "date" : "text"} defaultValue={String(v ?? "")} className={adminField} />}
                      {f.hint && <p className="mt-1 text-sm text-muted">{f.hint}</p>}
                    </div>
                  );
                })}
              </div>
              <button type="button" onClick={() => remove(r._id)} className="mt-4 inline-flex min-h-11 items-center rounded-full px-2 text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
                Remove {itemLabel.toLowerCase()} {n + 1}
              </button>
            </fieldset>
          </li>
        ))}
      </ol>
      <button type="button" onClick={add} className={`${adminButtonQuiet} mt-4`}>Add {itemLabel.toLowerCase()}</button>
    </div>
  );
}
