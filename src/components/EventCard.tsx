import Image from "next/image";
import Link from "next/link";
import { mediaUrl } from "@/lib/admin/media";
import { EVENT_PHASE_LABEL, EVENT_TYPE_LABEL, MODE_LABEL, eventAcceptsRegistration, eventHasEnded, type SiteEvent } from "@/lib/data/types";
import { formatDateTime } from "@/lib/format";
import { Badge, Tag } from "./ui";

/** One event in the listing. The whole card is the link; the state is text, never colour alone. */
export function EventCard({ event: e }: { event: SiteEvent }) {
  const img = mediaUrl(e.bannerPath);
  const state = eventHasEnded(e) ? EVENT_PHASE_LABEL.completed : e.phase === "registration_open" && !eventAcceptsRegistration(e) ? EVENT_PHASE_LABEL.registration_closed : EVENT_PHASE_LABEL[e.phase];
  return (
    <article className="group relative flex flex-col rounded-[var(--radius)] border border-line bg-wash p-6 transition-colors duration-200 hover:border-brand-text sm:p-8">
      {img && <div className="relative -mx-2 -mt-2 mb-6 aspect-[16/9] overflow-hidden rounded-[var(--radius-sm)]"><Image src={img} alt="" fill sizes="(min-width:768px) 560px, 92vw" className="object-cover" /></div>}
      <div className="flex flex-wrap items-center gap-2">
        {e.isFeatured && <Badge>Featured</Badge>}
        <Tag>{EVENT_TYPE_LABEL[e.type]}</Tag>
        <Tag>{state}</Tag>
      </div>
      <h3 className="display mt-5 text-3xl sm:text-4xl">
        <Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-[var(--radius)]">{e.title}</Link>
      </h3>
      {e.summary && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{e.summary}</p>}
      <p className="mt-6 font-mono text-[13px] text-muted">{[e.startsAt ? formatDateTime(e.startsAt) : "Date to be announced", e.mode && MODE_LABEL[e.mode]].filter(Boolean).join("  /  ")}</p>
      <div className="mt-auto flex justify-end pt-8">
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-[background-color,color,border-color,transform] duration-200 group-hover:-translate-y-px group-hover:border-glow group-hover:bg-glow group-hover:text-forest">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><path d="M4 14L14 4M6 4h8v8" /></svg>
        </span>
      </div>
    </article>
  );
}
