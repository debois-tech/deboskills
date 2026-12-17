"use client";
import { useState } from "react";
import type { Tag } from "@/lib/data/types";
import { adminField, adminLabel } from "./ui";

/** The "This has a cost" toggle with its price field. */
export function CostFields({ paid: initial = false, price, error }: { paid?: boolean; price?: number | null; error?: string }) {
  const [paid, setPaid] = useState(initial);
  return (
    <div>
      <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isPaid" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="size-5 accent-[var(--brand)]" />This has a cost</label>
      <div hidden={!paid} className="mt-3 max-w-xs">
        <label htmlFor="price" className={adminLabel}>Price (₹)</label>
        <input id="price" name="price" inputMode="numeric" defaultValue={price ?? ""} maxLength={12} className={adminField} aria-invalid={error ? true : undefined} aria-describedby={error ? "price-err" : undefined} />
        {error && <p id="price-err" className="mt-1 text-sm font-medium text-error">{error}</p>}
      </div>
    </div>
  );
}

export function TagsField({ tags, selected }: { tags: Tag[]; selected: string[] }) {
  if (!tags.length) return <p className="text-muted">No tags yet. <a href="/admin/tags" target="_blank" rel="noopener" className="font-semibold text-ink underline underline-offset-4">Add them under Tags<span className="sr-only"> (opens in a new tab)</span></a> first.</p>;
  return (
    <fieldset>
      <legend className="sr-only">Tags</legend>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <label key={t.id} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong px-4 text-sm font-semibold has-checked:border-transparent has-checked:bg-glow has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#4aae5e]">
            <input type="checkbox" name="tagIds" value={t.id} defaultChecked={selected.includes(t.id)} className="sr-only" />{t.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
