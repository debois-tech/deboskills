import { SearchTiles } from "@/components/bento/Catalog";
import { EventsView } from "@/components/bento/EventsView";
import { EmptyTile, TileGrid } from "@/components/bento/Tiles";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { ButtonLink, PageHero, Section, SectionHeader } from "@/components/ui";
import { EVENTS_PAGE } from "@/content/pages";
import { getPublishedEvents } from "@/lib/data/public";
import { eventHasEnded, todayIst } from "@/lib/data/types";
import { seoMeta } from "@/lib/seo";
import { eventItem } from "@/lib/student/items";

export function generateMetadata() { return seoMeta("Workshops and events", "Workshops, webinars and technical talks from DeboSkills. See the date, the speakers and how to attend.", "/events"); }

export default async function EventsPage() {
  const events = await getPublishedEvents();
  // "Previous" means the team marked it completed or its date has passed; everything else is still ahead (or undated) and is listed soonest first.
  const ended = (e: (typeof events)[number]) => e.phase === "completed" || eventHasEnded(e);
  const upcoming = events.filter((e) => !ended(e));
  const previous = events.filter(ended).reverse();

  const items: RhythmItem[] = [{
    key: "upcoming",
    render: (theme) => (
      <Section key="upcoming" theme={theme} className={theme === "white" ? "!pt-10" : "!pt-4"}>
        {upcoming.length
          ? <EventsView items={upcoming.map(eventItem)} today={todayIst()} dated={upcoming.flatMap((e) => (e.startsAt ? [{ slug: e.slug, title: e.title, day: todayIst(new Date(e.startsAt)) }] : []))} />
          : events.length
            ? <EmptyTile title="Nothing is scheduled right now." body="New sessions appear here as soon as they are announced." />
            : <EmptyTile title={EVENTS_PAGE.empty.title} body={EVENTS_PAGE.empty.body}><ButtonLink href="/contact">Ask a question</ButtonLink></EmptyTile>}
      </Section>
    ),
  }];
  if (previous.length) items.push({
    key: "previous",
    render: (theme) => (
      <Section key="previous" theme={theme} labelledBy="previous-title">
        <SectionHeader id="previous-title" title={EVENTS_PAGE.previous.title} />
        <TileGrid items={previous.map(eventItem)} />
      </Section>
    ),
  });
  items.push({
    key: "cta",
    render: (theme) => (
      <Section key="cta" theme={theme} labelledBy="cta">
        <div className="rounded-[var(--radius-lg)] border border-line bg-wash p-6 sm:p-12">
          <h2 id="cta" className="display text-4xl sm:text-6xl">{EVENTS_PAGE.cta.title}</h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">{EVENTS_PAGE.cta.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={EVENTS_PAGE.cta.primary.href}>{EVENTS_PAGE.cta.primary.label}</ButtonLink>
            <ButtonLink href={EVENTS_PAGE.cta.secondary.href} variant="secondary">{EVENTS_PAGE.cta.secondary.label}</ButtonLink>
          </div>
        </div>
      </Section>
    ),
  });

  return (
    <>
      <PageHero compact title={EVENTS_PAGE.title} lead={EVENTS_PAGE.lead}>{events.length > 0 && <SearchTiles items={events.map(eventItem)} />}</PageHero>
      {rhythm(items)}
    </>
  );
}
