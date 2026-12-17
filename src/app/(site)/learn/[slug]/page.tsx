import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EmptyTile, tileClass } from "@/components/bento/Tiles";
import { buttonClass } from "@/components/ui";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { formatDate, paragraphs } from "@/lib/format";
import { setLessonDone } from "@/lib/student/actions";
import { youtubeEmbed } from "@/lib/student/youtube";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My course", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Lesson = { id: string; title: string; video_url: string; section?: string };
type BatchRow = { code: string; start_date: string | null; end_date: string | null; schedule: string };
const TABS = [["lessons", "Lessons"], ["booklet", "Booklet"], ["links", "Links"]] as const;

export default async function LearnPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ lesson?: string; tab?: string }> }) {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const sb = await serverClient();
  // Signed-in client, no status filter: admins see any program, and an enrolled student keeps theirs after it is archived (programs_read_enrolled).
  const { data: program } = await sb.from("programs").select("id, title, venue, batches(code, start_date, end_date, schedule)").eq("slug", slug).maybeSingle();
  if (!program) notFound();
  const [{ data: enrollment }, { data: content }] = await Promise.all([
    sb.from("enrollments").select("done_lesson_ids").eq("user_id", user.userId).eq("program_id", program.id).maybeSingle(),
    // Row Level Security returns this only to admins and to people enrolled in the program.
    sb.from("program_content").select("lessons, booklet, links").eq("program_id", program.id).maybeSingle(),
  ]);
  if (!enrollment && user.role !== "admin") redirect(`/programs/${slug}`);

  const lessons = (content?.lessons ?? []) as Lesson[];
  const links = (content?.links ?? []) as { title: string; url: string }[];
  const booklet = paragraphs((content?.booklet as string | null) ?? "");
  const done = new Set((enrollment?.done_lesson_ids as string[] | null) ?? []);
  const tab = TABS.find(([k]) => k === query.tab)?.[0] ?? "lessons";
  const at = Math.max(0, lessons.findIndex((l) => (query.lesson ? l.id === query.lesson : !done.has(l.id))));
  const lesson = lessons[at] as Lesson | undefined;
  const count = lessons.filter((l) => done.has(l.id)).length;
  const video = lesson ? youtubeEmbed(lesson.video_url) : null;
  // Consecutive lessons with the same section form one group, so the admin's order (and the numbering) is kept.
  const groups: { section: string; from: number; items: Lesson[] }[] = [];
  lessons.forEach((l, i) => {
    const section = l.section ?? "", last = groups.at(-1);
    if (last?.section === section) last.items.push(l);
    else groups.push({ section, from: i, items: [l] });
  });
  const href = (id: string) => `/learn/${slug}?lesson=${encodeURIComponent(id)}`;
  const venue = (program.venue as string | null) ?? "";
  const batches = (program.batches ?? []) as BatchRow[];

  return (
    <section className="bg-paper py-8 text-ink on-dark sm:py-12" aria-labelledby="learn-title">
      <div className="container-x max-w-6xl">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 id="learn-title" className="display text-2xl sm:text-3xl">{program.title}</h1>
          <Link href="/account" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">My learning</Link>
        </div>
        {lessons.length > 0 && (
          <div className="mt-3 flex items-center gap-4">
            <progress value={count} max={lessons.length} aria-label="Course progress" className="h-2 w-full overflow-hidden rounded-full bg-wash [&::-moz-progress-bar]:bg-[#4aae5e] [&::-webkit-progress-bar]:bg-[#262626] [&::-webkit-progress-value]:bg-[#4aae5e]" />
            <p className="whitespace-nowrap text-sm text-muted">{count} of {lessons.length} done</p>
          </div>
        )}
        {(venue || batches.length > 0) && (
          <dl className={`${tileClass} mt-6 grid gap-4 p-5 text-[15px] sm:grid-cols-2`}>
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
        )}
        <nav aria-label="Course sections" className="mt-6 flex gap-2">
          {TABS.map(([k, label]) => (
            <Link key={k} href={`/learn/${slug}?tab=${k}${lesson ? `&lesson=${encodeURIComponent(lesson.id)}` : ""}`} aria-current={k === tab ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm font-semibold aria-[current=page]:border-transparent aria-[current=page]:bg-glow aria-[current=page]:text-forest">{label}</Link>
          ))}
        </nav>

        <div className="mt-6">
          {tab === "lessons" && (lesson ? (
            <>
              {video
                ? <iframe key={lesson.id} src={video} title={lesson.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="aspect-video w-full rounded-[var(--radius-lg)] border border-line bg-wash" />
                : <div className={`${tileClass} grid aspect-video place-items-center p-6 text-center text-muted`}>The video for this lesson has not been added yet.</div>}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="display text-2xl sm:text-3xl">{lesson.title}</h2>
                <div className="flex flex-wrap gap-2">
                  {at > 0 && <Link href={href(lessons[at - 1].id)} className={buttonClass("secondary")}>Previous</Link>}
                  {enrollment && (
                    <form action={setLessonDone}>
                      <input type="hidden" name="id" value={program.id} /><input type="hidden" name="slug" value={slug} /><input type="hidden" name="lesson" value={lesson.id} />
                      <input type="hidden" name="next" value={lessons[at + 1]?.id ?? ""} /><input type="hidden" name="done" value={done.has(lesson.id) ? "0" : "1"} />
                      <button type="submit" className={buttonClass(done.has(lesson.id) ? "secondary" : "primary")}>{done.has(lesson.id) ? "Mark not done" : at + 1 < lessons.length ? "Mark done, next" : "Mark done"}</button>
                    </form>
                  )}
                </div>
              </div>
              <div className="mt-8 space-y-8">
                {groups.map((g) => (
                  <div key={g.from}>
                    {g.section && <h3 className="mb-3 text-lg font-semibold">{g.section}</h3>}
                    <ol start={g.from + 1} className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      {g.items.map((l, i) => (
                        <li key={l.id} className="flex flex-col">
                          <Link href={href(l.id)} aria-current={l.id === lesson.id ? "true" : undefined} className={`${tileClass} flex flex-1 flex-col gap-2 p-4 aria-[current=true]:border-[#4aae5e]`}>
                            <span className="font-mono text-xs font-semibold text-brand-text">{String(g.from + i + 1).padStart(2, "0")}{done.has(l.id) && " done"}</span>
                            <span className="text-sm font-semibold leading-snug">{l.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </>
          ) : <EmptyTile title="No lessons yet" body="Lessons will appear here as soon as they are added." />)}

          {tab === "booklet" && (booklet.length > 0
            ? <article className="light-surface mx-auto max-w-3xl space-y-5 rounded-[var(--radius-lg)] p-6 text-[17px] leading-relaxed sm:p-10">{booklet.map((t, i) => <p key={i} className="whitespace-pre-line">{t}</p>)}</article>
            : <EmptyTile title="No booklet yet" body="Reading material for this program will appear here." />)}

          {tab === "links" && (links.length > 0
            ? <ul className="grid gap-3 sm:grid-cols-2">{links.map((l, i) => <li key={i}><a href={l.url} target="_blank" rel="noopener noreferrer" className={`${tileClass} flex min-h-16 items-center px-5 font-semibold underline-offset-4 hover:underline`}>{l.title}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul>
            : <EmptyTile title="No links yet" body="Useful links for this program will appear here." />)}
        </div>
      </div>
    </section>
  );
}
