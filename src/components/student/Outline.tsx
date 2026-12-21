import Link from "next/link";
import type { LessonType } from "@/lib/lessons";

export type OutlineLesson = { id: string; title: string; type: LessonType; video_url: string; body: string };
export type OutlineGroup = { section: string; from: number; items: OutlineLesson[] };

/** Type icons: a play triangle in a circle for a video, a page with text lines for a booklet. */
const TYPE_PATH = { video: <><circle cx="12" cy="12" r="9" /><path d="M10 8.500v7l5.500-3.500z" /></>, booklet: <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></> };
const svg = { "aria-hidden": true, width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", className: "mt-0.5 shrink-0" } as const;

/** The curriculum: one native <details> per module, current lesson marked, finished lessons ticked. Server-rendered; every lesson is a plain link. */
export function Outline({ groups, current, done, href }: { groups: OutlineGroup[]; current: string | undefined; done: Set<string>; href: (id: string) => string }) {
  return (
    <div className="space-y-2">
      {groups.map((g) => {
        const ticks = g.items.filter((l) => done.has(l.id)).length;
        return (
          <details key={g.from} open={groups.length === 1 || g.items.some((l) => l.id === current)} className="group rounded-[var(--radius)] bg-wash">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-2 font-semibold [&::-webkit-details-marker]:hidden">
              <svg {...svg} className="shrink-0 transition-transform group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
              <span className="min-w-0 flex-1 break-words">{g.section || "Lessons"}</span>
              <span className="shrink-0 text-xs font-normal text-muted">{ticks}/{g.items.length}<span className="sr-only"> lessons done</span></span>
            </summary>
            <ol className="border-t border-line-soft">
              {g.items.map((l, i) => {
                const isDone = done.has(l.id), isNow = l.id === current;
                return (
                  <li key={l.id}>
                    <Link href={href(l.id)} aria-current={isNow ? "true" : undefined} className="flex min-h-12 items-start gap-3 px-4 py-3 text-sm hover:bg-forest-3 aria-[current=true]:bg-forest-3 aria-[current=true]:font-semibold aria-[current=true]:shadow-[inset_3px_0_0_var(--color-glow)]">
                      <svg {...svg} className={`mt-0.5 shrink-0 ${isNow || isDone ? "text-brand-text" : "text-muted"}`}>{TYPE_PATH[l.type]}</svg>
                      <span className="min-w-0 break-words"><span className="font-mono text-xs text-muted">{String(g.from + i + 1).padStart(2, "0")}</span> {l.title}
                        <span className="sr-only"> ({l.type === "video" ? "video" : "booklet"})</span>{isDone && <span className="sr-only"> (completed)</span>}{isNow && <span className="sr-only"> (current lesson)</span>}
                        {(l.type === "video" ? !l.video_url : !l.body.trim()) && <span className="block text-xs font-normal text-muted">{l.type === "video" ? "Video" : "Booklet"} coming soon</span>}
                      </span>
                      {isDone && <svg {...svg} className="ml-auto mt-0.5 shrink-0 text-brand-text"><circle cx="12" cy="12" r="9" /><path d="M8 12.500l3 3 5-6" /></svg>}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </details>
        );
      })}
    </div>
  );
}
