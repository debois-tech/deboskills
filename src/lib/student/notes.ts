/** Private lesson notes (Markdown). Pure helpers, shared by the server action, the loader and the editor. */
export const NOTE_MAX = 20000;

/** What the editor shows after each save: `body` is the last SAVED text. */
export type NoteState = { body: string; status?: "saved" | "error"; error?: string };

/** Unix newlines, and no NUL characters (Postgres text cannot store them). `tooLong` is checked after cleaning, so the counter and the server agree. */
export function clampNote(raw: unknown): { body: string; tooLong: boolean } {
  const body = (typeof raw === "string" ? raw : "").replace(/\r\n?/g, "\n").replaceAll("\0", "");
  return { body, tooLong: body.length > NOTE_MAX };
}

/** True when the notes table is not there yet (migration unapplied): Postgres 42P01 or PostgREST PGRST205. */
export const notesTableMissing = (e: { code?: string; message?: string } | null | undefined) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /lesson_notes.*(does not exist|schema cache)/i.test(e.message ?? ""));
