"use client";
import { useActionState, useId, useRef, useState, type ReactNode } from "react";
import { tileClass } from "@/components/bento/Tiles";
import { buttonClass, labelClass } from "@/components/ui";
import { saveNote } from "@/lib/student/actions";
import { NOTE_MAX, type NoteState } from "@/lib/student/notes";

const seg = "ctl inline-flex min-h-11 items-center rounded-full border border-transparent px-[15px] text-sm font-semibold text-muted aria-pressed:bg-ink aria-pressed:text-paper";

/** Private Markdown notes for one lesson. `preview` is the SAVED note rendered on the server (Markdown is a server component), so Preview shows the last save. Mount with key={lessonId}. */
export function NotesEditor({ programId, slug, lessonId, initial, preview }: { programId: string; slug: string; lessonId: string; initial: string; preview: ReactNode }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<NoteState, FormData>(saveNote, { body: initial });
  const [value, setValue] = useState(initial);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const dirty = value !== state.body, over = value.length > NOTE_MAX;
  const status = pending ? "Saving…" : state.status === "error" && state.error ? state.error : dirty ? "Unsaved changes" : state.status === "saved" ? "Saved" : "";

  return (
    <form ref={form} action={action} className={`${tileClass} min-w-0 space-y-3 p-4 sm:p-5`}>
      <input type="hidden" name="program" value={programId} /><input type="hidden" name="slug" value={slug} /><input type="hidden" name="lesson" value={lessonId} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${id}-body`} className={labelClass}>Your private notes for this lesson</label>
        <div className="flex gap-1 rounded-full bg-paper p-1" role="group" aria-label="Notes view">
          <button type="button" aria-pressed={mode === "write"} onClick={() => setMode("write")} className={seg}>Write</button>
          <button type="button" aria-pressed={mode === "preview"} onClick={() => setMode("preview")} className={seg}>Preview</button>
        </div>
      </div>
      <textarea
        id={`${id}-body`} name="body" value={value} rows={10} spellCheck
        onChange={(e) => setValue(e.target.value)}
        // Autosave when leaving the box, unless the click is on Save itself (that submits anyway).
        onBlur={(e) => { if (dirty && !over && !pending && !(e.relatedTarget as HTMLElement | null)?.closest("button[type=submit]")) form.current?.requestSubmit(); }}
        aria-describedby={`${id}-hint ${id}-count`} aria-invalid={over || undefined}
        className={`mt-1 block min-h-48 w-full resize-y rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 font-mono text-ui text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-error ${mode === "preview" ? "hidden" : ""}`}
      />
      {mode === "preview" && (
        <div className="min-h-48 min-w-0 break-words rounded-[var(--radius-sm)] bg-paper p-4">
          {dirty && <p className="mb-3 text-sm text-muted">Showing your last saved note. Save to update the preview.</p>}
          {state.body.trim() ? preview : <p className="text-muted">Nothing saved yet.</p>}
        </div>
      )}
      <p id={`${id}-hint`} className="text-sm text-muted">Only you can see these notes. Markdown works: <code className="font-mono"># heading</code>, <code className="font-mono">**bold**</code>, <code className="font-mono">- list</code>, <code className="font-mono">`code`</code>.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || over || !dirty} className={buttonClass("primary")}>Save notes</button>
        <p id={`${id}-count`} className={`text-sm ${over ? "font-semibold text-error" : "text-muted"}`}>{value.length.toLocaleString("en-IN")} / {NOTE_MAX.toLocaleString("en-IN")}</p>
        <p role="status" aria-live="polite" className={`text-sm font-semibold ${state.status === "error" && !dirty ? "text-error" : "text-brand-text"}`}>{status}</p>
      </div>
    </form>
  );
}
