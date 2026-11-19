import { ProgramCard } from "@/components/ProgramCard";
import { rhythm } from "@/components/rhythm";
import { ButtonLink, PageHero, Section } from "@/components/ui";
import { InView } from "@/components/InView";
import { getPublishedPrograms } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Programs", "Practical, project-based technology programs from DeboSkills. Open one to see the curriculum, tools and schedule.", "/programs");

export default async function ProgramsPage() {
  const programs = await getPublishedPrograms();
  return (
    <>
      <PageHero title="Programs." lead="Practical technology programs. Open one to see the full curriculum, tools and schedule." />
      {rhythm([{
        key: "list",
        render: (theme) => (
          <Section key="list" theme={theme} labelledBy="program-list-title">
            <h2 id="program-list-title" className="sr-only">All programs</h2>
            {programs.length ? (
              <InView threshold={0.05}>
                <div className="reveal grid gap-6 md:grid-cols-2">{programs.map((p) => <ProgramCard key={p.slug} program={p} />)}</div>
              </InView>
            ) : (
              <div className="max-w-2xl border-t-2 border-ink pt-6">
                <h3 className="display text-3xl sm:text-4xl">No programs are published yet.</h3>
                <p className="mt-3 text-lg text-muted">The first programs are being finalised. Leave your details and the team will write to you when a batch opens.</p>
                <div className="mt-6"><ButtonLink href="/apply">Share your details</ButtonLink></div>
              </div>
            )}
            <div className="mt-12 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-xl text-lg text-muted">Not sure which program fits? Tell us where you are now and we will point you to the right one.</p>
              <ButtonLink href="/contact" variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "programs_list" }}>Ask a question</ButtonLink>
            </div>
          </Section>
        ),
      }])}
    </>
  );
}
