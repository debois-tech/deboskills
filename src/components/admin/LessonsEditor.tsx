"use client";
import { useState } from "react";
import { videoLinkProblem, youtubeEmbed } from "@/lib/student/youtube";
import { BOOKLET_MAX_CHARS, lessonType, type LessonType, type StoredLesson } from "@/lib/lessons";
import { BookletField } from "./BookletField";
import { adminButtonQuiet, adminField, adminLabel } from "./ui";

const TYPE_LABEL: Record<LessonType, string> = { video: "Video", booklet: "Booklet" };

const rowButton = "inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline aria-disabled:pointer-events-none aria-disabled:opacity-40";

/**
 * The lessons of a program, each a Video OR a Booklet. Fields are named `lessons[position][key]`, so the order on screen is the order the server reads,
 * while each lesson's id travels with it (students' completion ticks point at it). Nothing is saved until the form is submitted.
 * Flipping the type keeps the other type's text here in state, but only the active type's field is rendered, so only it is submitted (and the server drops the rest anyway).
 */
type Row = { id: string; title: string; type: LessonType; video_url: string; body: string; section: string; preview: boolean; saved: string };

export function LessonsEditor({ initial, error }: { initial: StoredLesson[]; error?: string }) {
  const [rows, setRows] = useState(() => initial.map((l) => ({ id: l.id, title: l.title ?? "", type: lessonType(l), video_url: l.video_url ?? "", body: l.body ?? "", section: l.section ?? "", preview: l.preview ?? false, saved: l.video_url ?? "" })));
  const set = (id: string, patch: Partial<Row>) => setRows((r) => r.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const move = (i: number, by: number) => setRows((r) => {
    if (!r[i + by]) return r;
    const c = [...r];
    [c[i], c[i + by]] = [c[i + by], c[i]];
    return c;
  });
  // A new lesson starts in the same section as the one above it.
  const add = () => setRows((r) => [...r, { id: crypto.randomUUID(), title: "", type: "video", video_url: "", body: "", section: r.at(-1)?.section ?? "", preview: false, saved: "" }]);

  return (
    <div>
      {error && <p role="alert" className="mb-3 text-sm font-medium text-error">{error}</p>}
      <datalist id="lesson-sections">{[...new Set(rows.map((l) => l.section.trim()).filter(Boolean))].map((s) => <option key={s} value={s} />)}</datalist>
      <ol className="space-y-4">
        {rows.map((l, i) => {
          const n = i + 1, name = (k: string) => `lessons[${i}][${k}]`, field = (k: string) => `lesson-${l.id}-${k}`;
          const video = l.type === "video", embed = video ? youtubeEmbed(l.video_url.trim()) : null, problem = video ? videoLinkProblem(l.video_url) : null;
          return (
            <li key={l.id} className="rounded-[var(--radius)] border border-line p-4 sm:p-5">
              <div className="-mt-2 mb-2 flex flex-wrap items-center justify-between gap-x-3">
                <h3 className="text-sm font-semibold text-muted">Lesson {n} · {TYPE_LABEL[l.type]}</h3>
                <div className="-mx-3 flex flex-wrap sm:mx-0 sm:-mr-3">
                  <button type="button" onClick={() => move(i, -1)} aria-disabled={i === 0} className={rowButton}>Move up<span className="sr-only">, lesson {n}</span></button>
                  <button type="button" onClick={() => move(i, 1)} aria-disabled={i === rows.length - 1} className={rowButton}>Move down<span className="sr-only">, lesson {n}</span></button>
                  <button type="button" onClick={() => setRows((r) => r.filter((x) => x.id !== l.id))} className={rowButton}>Remove<span className="sr-only"> lesson {n}</span></button>
                </div>
              </div>
              <input type="hidden" name={name("id")} value={l.id} />
              <fieldset className="mb-4 min-w-0">
                <legend className="sr-only">Type of lesson {n}</legend>
                <div className="inline-flex rounded-full border border-line-strong p-0.5">
                  {(["video", "booklet"] as const).map((t) => (
                    <label key={t} className="inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 text-sm font-semibold text-muted has-[:checked]:bg-glow has-[:checked]:text-forest has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand">
                      <input type="radio" name={name("type")} value={t} checked={l.type === t} onChange={() => set(l.id, { type: t })} className="sr-only" />
                      {TYPE_LABEL[t]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className={video ? "grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_18rem]" : "grid gap-4"}>
                <div className="grid gap-4">
                  <div>
                    <label htmlFor={field("title")} className={adminLabel}>Lesson title</label>
                    <input id={field("title")} name={name("title")} value={l.title} onChange={(e) => set(l.id, { title: e.target.value })} maxLength={200} className={adminField} />
                  </div>
                  {video ? (
                    <div>
                      <input type="hidden" name={name("saved")} value={l.saved} />
                      <label htmlFor={field("video")} className={adminLabel}>YouTube link</label>
                      <input id={field("video")} name={name("video_url")} value={l.video_url} onChange={(e) => set(l.id, { video_url: e.target.value })} inputMode="url" maxLength={300} placeholder="https://youtu.be/..." aria-invalid={problem ? true : undefined} aria-describedby={problem ? field("warn") : undefined} className={adminField} />
                      <p id={field("warn")} aria-live="polite" className="mt-1 text-sm font-medium text-error empty:hidden">{problem}</p>
                    </div>
                  ) : (
                    <div>
                      <BookletField name={name("body")} value={l.body} onChange={(body) => set(l.id, { body })} />
                      <p aria-live="polite" className={`mt-1 text-sm ${l.body.length >= BOOKLET_MAX_CHARS ? "font-semibold text-error" : "text-muted"}`}>{l.body.length.toLocaleString("en-IN")} of {BOOKLET_MAX_CHARS.toLocaleString("en-IN")} characters.{l.body.length >= BOOKLET_MAX_CHARS ? " That is the limit; shorten it or split it into two lessons." : ""}</p>
                    </div>
                  )}
                  <div>
                    <label htmlFor={field("section")} className={adminLabel}>Section <span className="font-normal text-muted">(optional)</span></label>
                    <input id={field("section")} name={name("section")} value={l.section} onChange={(e) => set(l.id, { section: e.target.value })} list="lesson-sections" maxLength={120} placeholder="For example, Week 1" className={adminField} />
                  </div>
                  <label className="flex min-h-11 items-center gap-3">
                    <input type="checkbox" name={name("preview")} checked={l.preview} onChange={(e) => set(l.id, { preview: e.target.checked })} className="size-5 shrink-0 accent-[var(--brand)]" />
                    <span><span className="block text-sm font-semibold">Free preview</span><span className="block text-sm text-muted">{video ? "Anyone can watch it on the program page, without enrolling." : "Its title is listed on the program page. The text itself stays for enrolled students."}</span></span>
                  </label>
                </div>
                {video && (embed
                  ? <div className="relative aspect-video w-full min-w-0 max-w-full overflow-hidden rounded-[var(--radius-sm)] border border-line bg-wash md:mt-6"><iframe key={embed} src={embed} loading="lazy" title={`Preview of lesson ${n}${l.title ? `: ${l.title}` : ""}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" /></div>
                  : <div className="grid aspect-video w-full place-items-center rounded-[var(--radius-sm)] border border-dashed border-line-strong p-4 text-center text-sm text-muted md:mt-6">{problem ? "No preview for this link." : "The video appears here when you paste its link."}</div>)}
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
