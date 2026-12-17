import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AttendCard } from "@/components/bento/Actions";
import { Cover, chipClass, tileClass } from "@/components/bento/Tiles";
import { FAQAccordion } from "@/components/FAQAccordion";
import { Breadcrumb } from "@/components/ui";
import { EVENTS_PAGE } from "@/content/pages";
import { SITE } from "@/content/site";
import { getPublishedEvent } from "@/lib/data/public";
import { EVENT_TYPE_LABEL, MODE_LABEL, eventAcceptsRegistration, eventHasEnded } from "@/lib/data/types";
import { formatDate, formatDateTime, paragraphs } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { paidPrice } from "@/lib/student/items";
import { noticeKind } from "@/lib/student/notices";

type Params = { params: Promise<{ slug: string }> };

// Generated on first visit, then cached (events come from the database).
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const e = await getPublishedEvent((await params).slug);
  if (!e) return {};
  return pageMeta(e.seoTitle || e.title, e.seoDescription || e.summary || SITE.description, `/events/${e.slug}`);
}

export default async function EventPage({ params }: Params) {
  const e = await getPublishedEvent((await params).slug);
  if (!e) notFound();

  const state = eventHasEnded(e) || e.phase === "completed" ? "ended" : e.phase === "upcoming" ? "soon" : eventAcceptsRegistration(e) ? "open" : "closed";
  const description = paragraphs(e.description);
  const faqs = e.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer }));
  const card = `${tileClass} p-6 sm:p-8`;
  const h2 = "display mb-5 text-2xl sm:text-3xl";

  return (
    <>
      <div className="pb-6"><Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Events", href: "/events" }, { label: e.title }]} /></div>
      <section className="light-surface py-8 sm:py-14" aria-labelledby="event-title">
        <div className="container-x grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="grid gap-4 max-lg:order-last">
            <Cover path={e.bannerPath} priority className="h-52 rounded-[var(--radius-lg)] sm:h-80" />
            <div className={card}>
              <ul className="flex flex-wrap gap-2">
                {[EVENT_TYPE_LABEL[e.type], e.mode && MODE_LABEL[e.mode]].filter(Boolean).map((c) => <li key={c as string} className={chipClass}>{c}</li>)}
              </ul>
              <h1 id="event-title" className="display mt-4 text-3xl sm:text-5xl">{e.title}</h1>
              {e.summary && <p className="mt-4 text-lg leading-relaxed text-muted">{e.summary}</p>}
              {description.length > 0 && <div className="mt-6 space-y-4 text-[17px] leading-relaxed">{description.map((t, n) => <p key={n}>{t}</p>)}</div>}
            </div>
            {e.agenda.length > 0 && (
              <div className={card}>
                <h2 className={h2}>What we will cover</h2>
                <ol className="space-y-2">{e.agenda.map((a, n) => <li key={n} className="flex gap-4 rounded-[var(--radius)] bg-paper px-4 py-3"><span className="font-mono text-sm font-semibold text-brand-text">{String(n + 1).padStart(2, "0")}</span>{a}</li>)}</ol>
              </div>
            )}
            {e.speakers.length > 0 && (
              <div className={card}>
                <h2 className={h2}>Speakers</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {e.speakers.map((s, i) => (
                    <li key={`${s.name}-${i}`} className="rounded-[var(--radius)] border border-line bg-paper p-4">
                      <h3 className="text-lg font-bold">{s.name}</h3>
                      {s.designation && <p className="text-sm font-semibold text-muted">{s.designation}</p>}
                      {s.bio && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{s.bio}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {e.resources.length > 0 && (
              <div className={card}>
                <h2 className={h2}>Recordings and resources</h2>
                <ul className="space-y-2">
                  {e.resources.map((r, n) => <li key={n}><a href={r.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center rounded-[var(--radius)] bg-paper px-4 font-semibold underline-offset-4 hover:underline">{r.title}<span className="sr-only"> (opens in a new tab)</span></a></li>)}
                </ul>
              </div>
            )}
            {faqs.length > 0 && <div className={card}><h2 className={h2}>Questions</h2><FAQAccordion items={faqs} /></div>}
          </div>
          <AttendCard id={e.id} slug={e.slug} price={paidPrice(e)} paid={e.isPaid} payable={e.isPaid && Boolean(e.price)} state={state}
            live={noticeKind(e.startsAt, e.endsAt) === "live"} where={e.venue}
            deadline={e.registrationDeadline ? formatDate(e.registrationDeadline) : ""}
            when={e.startsAt ? `${formatDateTime(e.startsAt)}${e.endsAt ? ` to ${formatDateTime(e.endsAt)}` : ""}. ${EVENTS_PAGE.timeNote}` : "Date to be announced"} />
        </div>
      </section>
    </>
  );
}
