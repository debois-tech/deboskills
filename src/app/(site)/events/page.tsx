import { EventCard } from "@/components/EventCard";
import { InView } from "@/components/InView";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { ButtonLink, PageHero, Section, SectionHeader } from "@/components/ui";
import { EVENTS_PAGE } from "@/content/pages";
import { getPublishedEvents } from "@/lib/data/public";
import { eventHasEnded } from "@/lib/data/types";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Workshops and events", "Workshops, webinars and technical talks from DeboSkills. See the date, the speakers and how to register.", "/events"); }

export default async function EventsPage() {
  const events = await getPublishedEvents();
  // "Previous" means the team marked it completed or its date has passed; everything else is still ahead (or undated) and is listed soonest first.
  const ended = (e: (typeof events)[number]) => e.phase === "completed" || eventHasEnded(e);
  const upcoming = events.filter((e) => !ended(e));
  const previous = events.filter(ended).reverse();

  const items: RhythmItem[] = [];
  if (upcoming.length) items.push({
    key: "upcoming",
    render: (theme) => (
      <Section key="upcoming" theme={theme} labelledBy="upcoming-title">
        <SectionHeader id="upcoming-title" title={EVENTS_PAGE.upcoming.title} lead={EVENTS_PAGE.timeNote} />
        <InView threshold={0.05}><div className="reveal grid gap-6 md:grid-cols-2">{upcoming.map((e) => <EventCard key={e.slug} event={e} />)}</div></InView>
      </Section>
    ),
  });
  if (previous.length) items.push({
    key: "previous",
    render: (theme) => (
      <Section key="previous" theme={theme} labelledBy="previous-title">
        <SectionHeader id="previous-title" title={EVENTS_PAGE.previous.title} />
        <InView threshold={0.05}><div className="reveal grid gap-6 md:grid-cols-2">{previous.map((e) => <EventCard key={e.slug} event={e} />)}</div></InView>
      </Section>
    ),
  });
  if (!items.length) items.push({
    key: "empty",
    render: (theme) => (
      <Section key="empty" theme={theme} labelledBy="empty-title">
        <div className="max-w-2xl border-t-2 border-ink pt-6">
          <h2 id="empty-title" className="display text-3xl sm:text-4xl">{EVENTS_PAGE.empty.title}</h2>
          <p className="mt-3 text-lg text-muted">{EVENTS_PAGE.empty.body}</p>
          <div className="mt-6"><ButtonLink href="/contact">Ask a question</ButtonLink></div>
        </div>
      </Section>
    ),
  });
  items.push({
    key: "cta",
    render: (theme) => (
      <Section key="cta" theme={theme} labelledBy="cta">
        <div className="mx-auto max-w-4xl text-center">
          <h2 id="cta" className="display text-5xl sm:text-7xl lg:text-8xl">{EVENTS_PAGE.cta.title}</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{EVENTS_PAGE.cta.lead}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink href={EVENTS_PAGE.cta.primary.href}>{EVENTS_PAGE.cta.primary.label}</ButtonLink>
            <ButtonLink href={EVENTS_PAGE.cta.secondary.href} variant="secondary">{EVENTS_PAGE.cta.secondary.label}</ButtonLink>
          </div>
        </div>
      </Section>
    ),
  });

  return (
    <>
      <PageHero title={EVENTS_PAGE.title} lead={EVENTS_PAGE.lead} />
      {rhythm(items)}
    </>
  );
}
