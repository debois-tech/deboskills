"use client";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type TabDef = { id: string; label: string };

/** Accessible tabs (tablist/tab/tabpanel, arrow keys, Home/End). Every panel is rendered by the server and only hidden here, so a half-written note survives a tab switch. */
export function LessonTabs({ tabs, panels, initial }: { tabs: TabDef[]; panels: Record<string, ReactNode>; initial: string }) {
  const uid = useId();
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(tabs.some((t) => t.id === initial) ? initial : tabs[0].id);

  function onKey(e: KeyboardEvent) {
    const last = tabs.length - 1, at = tabs.findIndex((t) => t.id === active);
    const to = e.key === "ArrowRight" ? (at + 1) % tabs.length : e.key === "ArrowLeft" ? (at - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    setActive(tabs[to].id);
    list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[to]?.focus();
  }

  return (
    <div>
      <div ref={list} role="tablist" aria-label="Lesson sections" onKeyDown={onKey} className="scroll-row flex gap-1 border-b border-line-soft">
        {tabs.map((t) => (
          <button
            key={t.id} type="button" role="tab" id={`${uid}-t-${t.id}`} aria-selected={active === t.id} aria-controls={`${uid}-p-${t.id}`} tabIndex={active === t.id ? 0 : -1}
            onClick={() => setActive(t.id)}
            className="min-h-11 shrink-0 px-4 text-sm font-semibold text-muted hover:text-ink focus-visible:-outline-offset-3 aria-selected:text-ink aria-selected:shadow-[inset_0_-2px_0_var(--color-glow)]"
          >{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`${uid}-p-${t.id}`} aria-labelledby={`${uid}-t-${t.id}`} hidden={active !== t.id} tabIndex={0} className="min-w-0 pt-5">
          {panels[t.id]}
        </div>
      ))}
    </div>
  );
}
