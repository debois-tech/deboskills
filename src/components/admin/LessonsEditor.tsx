"use client";
import { useState } from "react";
import { videoLinkProblem, youtubeEmbed } from "@/lib/student/youtube";
import { adminButtonQuiet, adminField, adminLabel } from "./ui";

export type LessonRow = { id: string; title: string; video_url: string; section?: string; preview?: boolean };

const rowButton = "inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline aria-disabled:pointer-events-none aria-disabled:opacity-40";

/**
 * The recorded lessons of a program. Fields are named `lessons[position][key]`, so the order on screen is the order the server reads,
 * while each lesson's id travels with it (students' completion ticks point at it). Nothing is saved until the form is submitted.
 */
export function LessonsEditor({ initial, error }: { initial: LessonRow[]; error?: string }) {
  const [rows, setRows] = useState(() => initial.map((l) => ({ ...l, section: l.section ?? "", preview: l.preview ?? false, saved: l.video_url })));
  const set = (id: string, patch: Partial<LessonRow>) => setRows((r) => r.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const move = (i: number, by: number) => setRows((r) => {
    if (!r[i + by]) return r;
    const c = [...r];
    [c[i], c[i + by]] = [c[i + by], c[i]];
    return c;
  });
  // A new lesson starts in the same section as the one above it.
  const add = () => setRows((r) => [...r, { id: crypto.randomUUID(), title: "", video_url: "", section: r.at(-1)?.section ?? "", preview: false, saved: "" }]);

  return (
    <div>
      {error && <p role="alert" className="mb-3 text-sm font-medium text-error">{error}</p>}
      <datalist id="lesson-sections">{[...new Set(rows.map((l) => l.section.trim()).filter(Boolean))].map((s) => <option key={s} value={s} />)}</datalist>
      <ol className="space-y-4">
        {rows.map((l, i) => {
          const n = i + 1, name = (k: string) => `lessons[${i}][${k}]`, field = (k: string) => `lesson-${l.id}-${k}`;
          const embed = youtubeEmbed(l.video_url.trim()), problem = videoLinkProblem(l.video_url);
          return (
            <li key={l.id} className="rounded-[var(--radius)] border border-line p-4 sm:p-5">
              <div className="-mt-2 mb-2 flex flex-wrap items-center justify-between gap-x-3">
                <h3 className="text-sm font-semibold text-muted">Lesson {n}</h3>
                <div className="-mx-3 flex flex-wrap sm:mx-0 sm:-mr-3">
                  <button type="button" onClick={() => move(i, -1)} aria-disabled={i === 0} className={rowButton}>Move up<span className="sr-only">, lesson {n}</span></button>
                  <button type="button" onClick={() => move(i, 1)} aria-disabled={i === rows.length - 1} className={rowButton}>Move down<span className="sr-only">, lesson {n}</span></button>
                  <button type="button" onClick={() => setRows((r) => r.filter((x) => x.id !== l.id))} className={rowButton}>Remove<span className="sr-only"> lesson {n}</span></button>
                </div>
              </div>
              <input type="hidden" name={name("id")} value={l.id} />
              <input type="hidden" name={name("saved")} value={l.saved} />
              <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="grid gap-4">
                  <div>
                    <label htmlFor={field("title")} className={adminLabel}>Lesson title</label>
                    <input id={field("title")} name={name("title")} value={l.title} onChange={(e) => set(l.id, { title: e.target.value })} maxLength={200} className={adminField} />
                  </div>
                  <div>
                    <label htmlFor={field("video")} className={adminLabel}>YouTube link</label>
                    <input id={field("video")} name={name("video_url")} value={l.video_url} onChange={(e) => set(l.id, { video_url: e.target.value })} inputMode="url" maxLength={300} placeholder="https://youtu.be/..." aria-invalid={problem ? true : undefined} aria-describedby={problem ? field("warn") : undefined} className={adminField} />
                    <p id={field("warn")} aria-live="polite" className="mt-1 text-sm font-medium text-error empty:hidden">{problem}</p>
                  </div>
                  <div>
                    <label htmlFor={field("section")} className={adminLabel}>Section <span className="font-normal text-muted">(optional)</span></label>
                    <input id={field("section")} name={name("section")} value={l.section} onChange={(e) => set(l.id, { section: e.target.value })} list="lesson-sections" maxLength={120} placeholder="For example, Week 1" className={adminField} />
                  </div>
                  <label className="flex min-h-11 items-center gap-3">
                    <input type="checkbox" name={name("preview")} checked={l.preview} onChange={(e) => set(l.id, { preview: e.target.checked })} className="size-5 shrink-0 accent-[var(--brand)]" />
                    <span><span className="block text-sm font-semibold">Free preview</span><span className="block text-sm text-muted">Anyone can watch it on the program page, without enrolling.</span></span>
                  </label>
                </div>
                {embed
                  ? <iframe key={embed} src={embed} loading="lazy" title={`Preview of lesson ${n}${l.title ? `: ${l.title}` : ""}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="aspect-video w-full rounded-[var(--radius-sm)] border border-line bg-wash md:mt-6" />
                  : <div className="grid aspect-video w-full place-items-center rounded-[var(--radius-sm)] border border-dashed border-line-strong p-4 text-center text-sm text-muted md:mt-6">{problem ? "No preview for this link." : "The video appears here when you paste its link."}</div>}
              </div>
            </li>
          );
        })}
      </ol>
      {rows.length === 0 && <p className="text-muted">No lessons yet.</p>}
      <button type="button" onClick={add} className={`${adminButtonQuiet} mt-4`}>Add lesson</button>
    </div>
  );
}
