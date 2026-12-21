import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EmptyTile, tileClass } from "@/components/bento/Tiles";
import { Markdown } from "@/components/Markdown";
import { CourseContent } from "@/components/student/CourseContent";
import { LessonTabs, type TabDef } from "@/components/student/LessonTabs";
import { NotesEditor } from "@/components/student/NotesEditor";
import { Outline } from "@/components/student/Outline";
import { getNote } from "@/components/student/data";
import { buttonClass } from "@/components/ui";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { storedLessons, storedLinks, toLesson, type Lesson } from "@/lib/lessons";
import { formatDate } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { setLessonDone } from "@/lib/student/actions";
import { youtubeEmbed } from "@/lib/student/youtube";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My course", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const TAB_IDS = ["overview", "booklet", "links", "notes"]; // a legacy ?tab=curriculum is not in the list, so it opens Overview
type BatchRow = { code: string; start_date: string | null; end_date: string | null; schedule: string };

/** Markdown on the white reading card (the app is dark; long text reads better dark-on-white). */
const Reading = ({ source }: { source: string }) => <article className="light-surface mx-auto min-w-0 max-w-3xl break-words rounded-[var(--radius-lg)] p-6 text-prose sm:p-10"><Markdown source={source} /></article>;

export default async function LearnPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ lesson?: string; tab?: string }> }) {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const sb = await serverClient();
  // Signed-in client, no status filter: admins see any program, and an enrolled student keeps theirs after it is archived (programs_read_enrolled).
  const { data: program } = await sb.from("programs").select("id, title, summary, venue, batches(code, start_date, end_date, schedule)").eq("slug", slug).maybeSingle();
  if (!program) notFound();
  // The lesson normally depends on the enrollment and content, so the note can only start early for an explicit ?lesson= (a uuid; anything else is skipped).
  // It is used only if that lesson turns out to be the one shown, otherwise it is fetched below as before.
  const early = isUuid(query.lesson ?? "") ? getNote(program.id, query.lesson!).catch(() => null) : null;
  const [{ data: enrollment }, { data: content }] = await Promise.all([
    sb.from("enrollments").select("done_lesson_ids").eq("user_id", user.userId).eq("program_id", program.id).maybeSingle(),
    // Row Level Security returns this only to admins and to people enrolled in the program.
    sb.from("program_content").select("lessons, booklet, links").eq("program_id", program.id).maybeSingle(),
  ]);
  if (!enrollment && user.role !== "admin") redirect(`/programs/${slug}`);

  const lessons = storedLessons(content?.lessons).map(toLesson); // old rows have no type: they are videos
  const links = storedLinks(content?.links).filter((l) => l.url).map((l) => ({ url: l.url, title: l.title || l.url }));
  const legacyBooklet = ((content?.booklet as string | null) ?? "").trim(); // course-level text from before lessons could be booklets; shown only while it is still there
  const done = new Set((enrollment?.done_lesson_ids as string[] | null) ?? []);
  const at = Math.max(0, lessons.findIndex((l) => (query.lesson ? l.id === query.lesson : !done.has(l.id))));
  const lesson = lessons[at] as Lesson | undefined;
  const count = lessons.filter((l) => done.has(l.id)).length;
  const isBooklet = lesson?.type === "booklet";
  const video = lesson && !isBooklet ? youtubeEmbed(lesson.video_url) : null;
  // Consecutive lessons with the same section form one group, so the admin's order (and the numbering) is kept.
  const groups: { section: string; from: number; items: Lesson[] }[] = [];
  lessons.forEach((l, i) => {
    const section = l.section ?? "", last = groups.at(-1);
    if (last?.section === section) last.items.push(l);
    else groups.push({ section, from: i, items: [l] });
  });
  const href = (id: string) => `/learn/${slug}?lesson=${encodeURIComponent(id)}`;
  const venue = (program.venue as string | null) ?? "", summary = ((program.summary as string | null) ?? "").trim();
  const batches = (program.batches ?? []) as BatchRow[];
  const pct = lessons.length ? Math.round((count / lessons.length) * 100) : 0;
  const note = enrollment && lesson ? ((lesson.id === query.lesson ? await early : null) ?? await getNote(program.id, lesson.id)) : null;

  const tabs: TabDef[] = [
    { id: "overview", label: "Overview" },
    ...(legacyBooklet ? [{ id: "booklet", label: "Course booklet" }] : []),
    { id: "links", label: "Links" }, { id: "notes", label: "Notes" },
  ];
  // One primary (Mark done); Previous and Next are quiet, and every button is compact so the row fits beside the title and on a phone.
  const small = "!min-h-11 !px-4 !py-2";
  const controls = lesson && (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {at > 0 && <Link href={href(lessons[at - 1].id)} className={`${buttonClass("secondary")} ${small}`}><span aria-hidden>←</span>Previous</Link>}
      {at + 1 < lessons.length && <Link href={href(lessons[at + 1].id)} className={`${buttonClass("secondary")} ${small}`}>Next<span aria-hidden>→</span></Link>}
      {enrollment && (
        <form action={setLessonDone}>
          <input type="hidden" name="id" value={program.id} /><input type="hidden" name="slug" value={slug} /><input type="hidden" name="lesson" value={lesson.id} />
          <input type="hidden" name="next" value={lessons[at + 1]?.id ?? ""} /><input type="hidden" name="done" value={done.has(lesson.id) ? "0" : "1"} />
          <button type="submit" className={`${buttonClass(done.has(lesson.id) ? "secondary" : "primary")} ${small}`}>{done.has(lesson.id) ? "Mark not done" : at + 1 < lessons.length ? "Mark done, next" : "Mark done"}</button>
        </form>
      )}
    </div>
  );
  const panels = {
    overview: (
      <div className="space-y-4">
        {lesson && <p className="text-sm text-muted">Lesson {at + 1} of {lessons.length}{lesson.section ? ` · ${lesson.section}` : ""}</p>}
        <details className={`${tileClass} group`}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-semibold sm:px-5 [&::-webkit-details-marker]:hidden">About this course<span aria-hidden className="transition-transform group-open:rotate-90">›</span></summary>
          <div className="space-y-4 border-t border-line-soft px-4 py-4 text-ui sm:px-5">
            {summary && <p>{summary}</p>}
            {(venue || batches.length > 0) ? (
              <dl className="grid gap-4 sm:grid-cols-2">
                {venue && <div><dt className="text-sm text-muted">Where</dt><dd className="mt-1 whitespace-pre-line font-semibold">{venue}</dd></div>}
                {batches.map((b, i) => (
                  <div key={i}>
                    <dt className="text-sm text-muted">{b.code || "Batch"}</dt>
                    <dd className="mt-1 font-semibold">
                      {[b.start_date && `Starts ${formatDate(b.start_date)}`, b.end_date && `ends ${formatDate(b.end_date)}`].filter(Boolean).join(", ") || "Dates to be announced"}
                      {b.schedule && <span className="block font-normal text-muted">{b.schedule}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : !summary && <p className="text-muted">Nothing more to show yet.</p>}
          </div>
        </details>
      </div>
    ),
    booklet: <Reading source={legacyBooklet} />,
    links: links.length > 0
      ? <ul className="grid gap-3 sm:grid-cols-2">{links.map((l, i) => <li key={i}><a href={l.url} target="_blank" rel="noopener noreferrer" className={`${tileClass} flex min-h-16 items-center break-words px-5 font-semibold underline-offset-4 hover:underline`}>{l.title}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul>
      : <EmptyTile as="h3" title="No links yet" body="Useful links for this program will appear here." />,
    notes: !lesson ? <p className="text-muted">Pick a lesson to take notes on it.</p>
      : !note ? <p className="text-muted">Notes are for enrolled students.</p>
      : note.state === "off" ? <EmptyTile as="h3" title="Notes aren't switched on yet" body="Your lessons work as usual. Private notes will appear here once they are turned on." />
      : note.state === "error" ? <EmptyTile as="h3" title="Your notes did not load" body="Reload the page to try again." />
      : <NotesEditor key={lesson.id} programId={program.id} slug={slug} lessonId={lesson.id} initial={note.body} preview={note.body.trim() ? <Markdown source={note.body} /> : null} />,
  };

  return (
    <section className="bg-paper pb-8 pt-2 text-ink on-dark sm:pb-12 sm:pt-4" aria-labelledby="learn-title">
      <div className="container-x">
        {/* Slim chrome: where you are going back to, which course this is, how far along. The lesson title below is the real heading of the view. */}
        <header className="flex flex-col gap-x-5 gap-y-1 sm:flex-row sm:items-center">
          <Link href="/account" className="-ml-1 inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-full px-1 text-sm font-semibold text-muted hover:text-ink sm:self-auto"><span aria-hidden>←</span>My learning</Link>
          <h1 id="learn-title" className="display min-w-0 break-words text-h4 sm:flex-1 sm:truncate">{program.title}</h1>
          {lessons.length > 0 && (
            <div className="flex w-full shrink-0 items-center gap-3 py-2 sm:w-64">
              <progress value={count} max={lessons.length} aria-label="Course progress" className="h-1.5 w-full min-w-24 overflow-hidden rounded-full bg-wash [&::-moz-progress-bar]:bg-glow [&::-webkit-progress-bar]:bg-forest-3 [&::-webkit-progress-value]:bg-glow" />
              <p className="whitespace-nowrap text-xs tabular-nums text-muted">{pct}% · {count}/{lessons.length}<span className="sr-only"> lessons done</span></p>
            </div>
          )}
        </header>

        {/* One grid, one Outline. lg: video+controls and tabs stack in column 1, the outline is column 2 spanning both rows (sticky).
            Below lg the cells just follow DOM order: video, course content, tabs. */}
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8 lg:items-start">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            {lesson ? (
              <>
                {isBooklet ? (
                  <>
                    <h2 className="display min-w-0 break-words text-h3">{lesson.title}</h2>
                    <div className="mt-3">{controls}</div>
                    <div className="mt-4">{lesson.body.trim() ? <Reading source={lesson.body} /> : <div className={`${tileClass} grid min-h-48 place-items-center p-6 text-center text-muted`}>The text for this lesson has not been added yet.</div>}</div>
                    {/* A long booklet buries the buttons above, so they come again at the end of the article. */}
                    <div className="mt-6">{controls}</div>
                  </>
                ) : (
                  <>
                    {video
                      ? <div className="relative aspect-video w-full max-w-full overflow-hidden rounded-[var(--radius-lg)] bg-black"><iframe key={lesson.id} src={video} title={lesson.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" /></div>
                      : <div className={`${tileClass} grid aspect-video w-full place-items-center p-6 text-center text-muted`}>The video for this lesson has not been added yet.</div>}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                      <h2 className="display min-w-0 break-words text-h3">{lesson.title}</h2>
                      {controls}
                    </div>
                  </>
                )}
              </>
            ) : <EmptyTile title="No lessons yet" body="Lessons will appear here as soon as they are added." />}
          </div>

          {lessons.length > 0 && (
            // The sidebar sits one gap below the floating header (--header-bottom) and is capped to the space under it, so it scrolls inside itself.
            <aside aria-label="Course content" className="min-w-0 lg:sticky lg:top-[calc(var(--header-bottom)+0.75rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-var(--header-bottom)-1.5rem)] lg:overflow-y-auto lg:overscroll-contain">
              <CourseContent summary={<>Course content{lesson && <span className="ml-2 text-xs font-normal text-muted">Lesson {at + 1} of {lessons.length}</span>}</>}>
                <Outline groups={groups} current={lesson?.id} done={done} href={href} />
              </CourseContent>
            </aside>
          )}

          <div className="min-w-0 lg:col-start-1 lg:row-start-2"><LessonTabs tabs={tabs} panels={panels} initial={TAB_IDS.includes(query.tab ?? "") ? query.tab! : "overview"} /></div>
        </div>
      </div>
    </section>
  );
}
