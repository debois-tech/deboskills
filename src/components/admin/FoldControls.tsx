"use client";
import { useEffect } from "react";
import { adminButtonQuiet } from "./ui";

/** Open every <details> around `el`, so a field inside a folded section can be focused and seen. */
export function openAncestors(el: Element | null) {
  for (let d = el?.closest("details") ?? null; d; d = d.parentElement?.closest("details") ?? null) d.open = true;
}

/**
 * Browser validation (`required`, `pattern`) cannot focus a field inside a closed <details>, so the form just refused to submit with no sign why.
 * `invalid` does not bubble but can be caught in the capture phase: open the folded sections around the field before the browser tries to focus it.
 * Rendered once, in the admin layout.
 */
export function DetailsGuard() {
  useEffect(() => {
    const open = (e: Event) => openAncestors(e.target as Element);
    document.addEventListener("invalid", open, true);
    return () => document.removeEventListener("invalid", open, true);
  }, []);
  return null;
}

/** "Expand all / Collapse all" for a list whose items are `<Collapsible itemMark>`s. Put it inside the list's `[data-items]` wrapper. */
export function FoldAll({ label }: { label: string }) {
  const set = (btn: HTMLElement, open: boolean) => btn.closest("[data-items]")?.querySelectorAll<HTMLDetailsElement>("details[data-item]").forEach((d) => { d.open = open; });
  const cls = `${adminButtonQuiet} !px-3`;
  return (
    <div className="mb-3 flex justify-end gap-2">
      <button type="button" onClick={(e) => set(e.currentTarget, true)} className={cls}>Expand all<span className="sr-only"> {label}</span></button>
      <button type="button" onClick={(e) => set(e.currentTarget, false)} className={cls}>Collapse all<span className="sr-only"> {label}</span></button>
    </div>
  );
}
