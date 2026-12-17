import { GuestOnly } from "@/components/bento/Actions";
import Link from "next/link";
import { Catalog, SearchTiles } from "@/components/bento/Catalog";
import { EmptyTile, TileGrid } from "@/components/bento/Tiles";
import { rhythm } from "@/components/rhythm";
import { ButtonLink, PageHero, Section } from "@/components/ui";
import { PROGRAMS_PAGE } from "@/content/pages";
import { filterPrograms, getPublishedPrograms, hasFilters, parseProgramFilters } from "@/lib/data/public";
import { seoMeta } from "@/lib/seo";
import { programItem } from "@/lib/student/items";

export function generateMetadata() { return seoMeta("Programs", "Practical, project-based technology programs from DeboSkills. Open one to see the curriculum, tools and schedule.", "/programs"); }

// Searching happens in the popup. Filter links (?category=&tech=&level=&mode=&open=1) still work, without JavaScript too.
export default async function ProgramsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = parseProgramFilters(await searchParams);
  const all = (await getPublishedPrograms()).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.title.localeCompare(b.title));
  const filtered = hasFilters(f);
  const shown = filterPrograms(all, f).map(programItem);
  const items = all.map(programItem);

  return (
    <>
      <PageHero compact title={PROGRAMS_PAGE.title} lead={PROGRAMS_PAGE.lead}>{items.length > 0 && <SearchTiles items={items} />}</PageHero>
      {rhythm([
        {
          key: "list",
          render: (theme) => (
            <Section key="list" theme={theme} className="!pt-4">
              {!all.length ? (
                <EmptyTile title={PROGRAMS_PAGE.empty.title} body={PROGRAMS_PAGE.empty.body}><ButtonLink href="/apply">Share your details</ButtonLink></EmptyTile>
              ) : !filtered ? (
                <Catalog items={items} all="All programs" />
              ) : shown.length ? (
                <>
                  <h2 className="sr-only">Matching programs</h2>
                  <div className="mb-6 flex flex-wrap items-center gap-x-6">
                    <p role="status" className="text-muted">{shown.length} {shown.length === 1 ? "program" : "programs"} match.</p>
                    <Link href="/programs" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Clear filters</Link>
                  </div>
                  <TileGrid items={shown} />
                </>
              ) : (
                <EmptyTile title={PROGRAMS_PAGE.noMatch.title} body={PROGRAMS_PAGE.noMatch.body}><ButtonLink href="/programs" variant="secondary">Clear filters</ButtonLink></EmptyTile>
              )}
            </Section>
          ),
        },
        {
          key: "cta",
          render: (theme) => (
            <Section key="cta" theme={theme} labelledBy="cta">
              <div className="rounded-[var(--radius-lg)] border border-line bg-wash p-6 sm:p-12">
                <h2 id="cta" className="display text-4xl sm:text-6xl">{PROGRAMS_PAGE.cta.title}</h2>
                <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">{PROGRAMS_PAGE.cta.lead}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <GuestOnly><ButtonLink href="/signup" event="click_apply_now" eventProps={{ cta_id: "programs_closing" }}>Apply now</ButtonLink></GuestOnly>
                  <ButtonLink href="/contact" variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "programs_closing" }}>Ask a question</ButtonLink>
                </div>
              </div>
            </Section>
          ),
        },
      ])}
    </>
  );
}
