"use client";
import { useCallback, useId, useRef, useState } from "react";
import { BOOKLET_MAX_CHARS } from "@/lib/lessons";
import { adminButton, adminButtonQuiet, adminField, adminLabel } from "./ui";

const MAX_BYTES = 512 * 1024;
const EXT = /\.(md|markdown|txt)$/i;

/** Decodes a picked file as strict UTF-8 text. Returns the text, or a message saying why not. */
async function readBookletFile(file: File): Promise<{ text: string } | { error: string }> {
  if (!EXT.test(file.name) && !file.type.startsWith("text/")) return { error: "Choose a .md, .markdown or .txt file." };
  if (file.size > MAX_BYTES) return { error: "That file is over 512 KB. Split it up or trim it." };
  let text: string;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()); } catch { return { error: "That file is not UTF-8 text." }; }
  if (text.includes("\0")) return { error: "That file is not a text file." };
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (text.length > BOOKLET_MAX_CHARS) return { error: `That file is over ${BOOKLET_MAX_CHARS.toLocaleString("en-IN")} characters, the most a booklet can hold.` };
  return { text };
}

/**
 * One lesson's booklet: the writing box (Markdown) with an Import file button in the heading row. Controlled, so the lesson row keeps the text
 * when the admin flips the lesson to Video and back. `name` is the form field the server reads (`lessons[i][body]`).
 */
export function BookletField({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) {
  const uid = useId();
  const [fileName, setFileName] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [incoming, setIncoming] = useState<{ name: string; text: string } | null>(null); // waiting for replace-or-append
  const input = useRef<HTMLInputElement>(null);
  const importBtn = useRef<HTMLButtonElement>(null);
  // Stable ref callback: runs once when the replace/append prompt mounts and moves focus into it, so a keyboard or screen reader user knows it appeared.
  const focusPrompt = useCallback((el: HTMLDivElement | null) => el?.focus(), []);
  const close = () => { setIncoming(null); importBtn.current?.focus(); }; // back to where the choice started

  const apply = (file: string, text: string, mode: "replace" | "append") => {
    const next = mode === "append" ? `${value.replace(/\s+$/, "")}\n\n${text}` : text;
    if (next.length > BOOKLET_MAX_CHARS) { setStatus({ kind: "error", text: `That would be over ${BOOKLET_MAX_CHARS.toLocaleString("en-IN")} characters, the most a booklet can hold.` }); close(); return; }
    onChange(next); setFileName(file); close();
    setStatus({ kind: "ok", text: `${mode === "append" ? "Added" : "Imported"} ${file}. Review it below, then save.` });
  };

  async function onPick(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = ""; // so picking the same file again still fires
    if (!file) return;
    const r = await readBookletFile(file);
    if ("error" in r) { setIncoming(null); setStatus({ kind: "error", text: r.error }); return; }
    if (value.trim()) { setIncoming({ name: file.name, text: r.text }); setStatus({ kind: "ok", text: "Choose: replace, append, or cancel." }); } else apply(file.name, r.text, "replace");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={`${uid}-body`} className={adminLabel}>Booklet <span className="font-normal text-muted">(Markdown)</span></label>
        <button ref={importBtn} type="button" onClick={() => input.current?.click()} className={adminButtonQuiet}>Import file</button>
      </div>
      <input ref={input} type="file" hidden accept=".md,.markdown,.txt,text/markdown,text/plain" aria-label="Import a Markdown file into this booklet" onChange={onPick} />
      <p id={`${uid}-hint`} className="text-sm text-muted">Markdown: # headings, **bold**, - lists, [links](https://…), tables and code. A blank line starts a new paragraph; two spaces or a backslash at the end of a line force a line break. Images: upload to the site and use its link. Raw HTML is ignored.</p>
      <p role="status" aria-live="polite" className={`text-sm font-medium empty:hidden ${status?.kind === "error" ? "text-error" : "text-brand-text"}`}>{status?.text}</p>
      {incoming && (
        <div ref={focusPrompt} tabIndex={-1} role="group" aria-label={`Import ${incoming.name}`} className="space-y-3 outline-none focus-visible:ring-2 focus-visible:ring-glow rounded-[var(--radius)] border border-line-strong p-4">
          <p className="font-semibold">This booklet already has text. What should happen to {incoming.name}?</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => apply(incoming.name, incoming.text, "replace")} className={adminButton}>Replace the booklet</button>
            <button type="button" onClick={() => apply(incoming.name, incoming.text, "append")} className={adminButtonQuiet}>Append</button>
            <button type="button" onClick={() => { close(); setStatus({ kind: "ok", text: "Import cancelled." }); }} className={adminButtonQuiet}>Cancel</button>
          </div>
        </div>
      )}
      {fileName && (
        <p className="flex flex-wrap items-center gap-3 text-sm"><span>From <span className="font-mono font-semibold">{fileName}</span></span>
          <button type="button" onClick={() => { onChange(""); setFileName(""); setStatus({ kind: "ok", text: "Booklet cleared. Save to keep that." }); }} className={adminButtonQuiet}>Clear booklet</button></p>
      )}
      <textarea id={`${uid}-body`} name={name} rows={12} maxLength={BOOKLET_MAX_CHARS} value={value} aria-describedby={`${uid}-hint`} onChange={(e) => { onChange(e.target.value); setFileName(""); }} className={`${adminField} font-mono text-sm`} spellCheck />
    </div>
  );
}
