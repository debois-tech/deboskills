// Pure lesson model. No imports, so the conversion script (scripts/split-sample-booklets.mjs, plain Node) can load this very file.
/** A lesson is EITHER a video OR a booklet, never both. Old rows have no `type` and are videos. */
export const LESSON_TYPES = ["video", "booklet"] as const;
export type LessonType = (typeof LESSON_TYPES)[number];
export const BOOKLET_MAX_CHARS = 100000;

/** What is stored in program_content.lessons. A video lesson has `video_url` and no `body`; a booklet lesson has `body` (Markdown) and no `video_url`. */
export type StoredLesson = { id: string; title: string; type?: LessonType; video_url?: string; body?: string; section?: string; preview?: boolean };
/** A lesson as the pages use it: type resolved, both fields present (the unused one is ""). */
export type Lesson = { id: string; title: string; type: LessonType; video_url: string; body: string; section: string; preview: boolean };

export const lessonType = (l: { type?: unknown }): LessonType => (l.type === "booklet" ? "booklet" : "video");

const objects = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x)) : []);
const text = (v: unknown) => (typeof v === "string" ? v : "");
/** program_content.lessons as read from the database: untrusted jsonb that may be null, not a list, or hold half-filled rows. `type` and `preview` pass through. */
export const storedLessons = (v: unknown): StoredLesson[] =>
  objects(v).map((l) => ({ ...l, id: text(l.id), title: text(l.title), video_url: text(l.video_url), body: text(l.body), section: text(l.section) }));
/** program_content.links, same treatment. */
export const storedLinks = (v: unknown): { title: string; url: string }[] => objects(v).map((l) => ({ title: text(l.title), url: text(l.url) }));

/** Fills in the defaults of a stored lesson (type "video" when absent) and drops the field the type does not use. */
export function toLesson(l: StoredLesson): Lesson {
  const type = lessonType(l);
  return {
    id: l.id, title: l.title || "Untitled lesson", type, section: l.section ?? "", preview: l.preview === true,
    video_url: type === "video" ? (l.video_url ?? "") : "", body: type === "booklet" ? (l.body ?? "") : "",
  };
}

/** Title shown for a program's name without the "Sample:" test prefix. */
const plain = (title: string) => title.replace(/^\s*Sample:\s*/i, "").trim() || title;
/** Title of the booklet lesson that splitLegacyBooklet adds for a program. */
export const legacyBookletTitle = (programTitle: string) => `${plain(programTitle)} booklet`;

/**
 * Moves a program's course-level (legacy) booklet into its own booklet lesson at the end of the lessons list.
 * If the lessons already have sections, the new lesson gets its own "Booklet" section; otherwise it joins the flat list.
 * Idempotent: an empty legacy booklet changes nothing, and a booklet lesson that already holds the same text is not added twice.
 */
export function splitLegacyBooklet(
  content: { lessons: StoredLesson[]; booklet: string },
  programTitle: string,
  newId: () => string,
): { changed: boolean; lessons: StoredLesson[]; booklet: string; added: StoredLesson | null } {
  const body = (content.booklet ?? "").trim();
  if (!body) return { changed: false, lessons: content.lessons, booklet: content.booklet ?? "", added: null };
  if (content.lessons.some((l) => lessonType(l) === "booklet" && (l.body ?? "").trim() === body)) return { changed: true, lessons: content.lessons, booklet: "", added: null };
  const hasSections = content.lessons.some((l) => (l.section ?? "").trim());
  const added: StoredLesson = { id: newId(), title: legacyBookletTitle(programTitle), type: "booklet", body, section: hasSections ? "Booklet" : "", preview: false };
  return { changed: true, lessons: [...content.lessons, added], booklet: "", added };
}
