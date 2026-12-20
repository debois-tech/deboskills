"use client";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * The "Course content" wrapper around the (server-rendered) Outline. Below lg it is a native <details>, open to start with
 * (the Outline itself keeps only the current module open) so the lessons are one tap away under the video; tapping the summary folds it.
 * From lg up it is the always-open sidebar: the summary is hidden and a heading shows instead, and a matchMedia listener re-opens it
 * if it was folded on a narrow screen and the window then grew.
 */
export function CourseContent({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  const el = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)"); // Tailwind's lg
    const open = () => { if (mq.matches && el.current) el.current.open = true; };
    open();
    mq.addEventListener("change", open);
    return () => mq.removeEventListener("change", open);
  }, []);
  return (
    <details ref={el} open className="group/cc">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--radius)] border border-line bg-wash px-4 py-2 font-semibold lg:hidden [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <span aria-hidden className="transition-transform group-open/cc:rotate-90">›</span>
      </summary>
      <h2 className="mb-3 text-lg font-semibold max-lg:hidden">Course content</h2>
      <div className="max-lg:mt-3 max-lg:max-h-[60dvh] max-lg:overflow-y-auto max-lg:overscroll-contain">{children}</div>
    </details>
  );
}
