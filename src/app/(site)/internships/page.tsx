import { InView } from "@/components/InView";
import { InternshipCard } from "@/components/InternshipCard";
import { rhythm } from "@/components/rhythm";
import { ButtonLink, PageHero, Section } from "@/components/ui";
import { INTERNSHIPS_PAGE } from "@/content/pages";
import { getPublishedInternships } from "@/lib/data/public";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Internships", "Practical internships from DeboSkills. See what you will work on, who can apply and how to apply.", "/internships"); }

export default async function InternshipsPage() {
  const internships = await getPublishedInternships();
  return (
    <>
      <PageHero title={INTERNSHIPS_PAGE.title} lead={INTERNSHIPS_PAGE.lead} />
      {rhythm([
        {
          key: "list",
          render: (theme) => (
            <Section key="list" theme={theme} labelledBy="internship-list-title">
              <h2 id="internship-list-title" className="sr-only">All internships</h2>
              {internships.length ? (
                <InView threshold={0.05}><div className="reveal grid gap-6 md:grid-cols-2">{internships.map((i) => <InternshipCard key={i.slug} internship={i} />)}</div></InView>
              ) : (
                <div className="max-w-2xl border-t-2 border-ink pt-6">
                  <h3 className="display text-3xl sm:text-4xl">{INTERNSHIPS_PAGE.empty.title}</h3>
                  <p className="mt-3 text-lg text-muted">{INTERNSHIPS_PAGE.empty.body}</p>
                  <div className="mt-6"><ButtonLink href="/contact">Ask a question</ButtonLink></div>
                </div>
              )}
            </Section>
          ),
        },
        {
          key: "cta",
          render: (theme) => (
            <Section key="cta" theme={theme} labelledBy="cta">
              <div className="mx-auto max-w-4xl text-center">
                <h2 id="cta" className="display text-5xl sm:text-7xl lg:text-8xl">{INTERNSHIPS_PAGE.cta.title}</h2>
                <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{INTERNSHIPS_PAGE.cta.lead}</p>
                <div className="mt-9 flex flex-wrap justify-center gap-3">
                  <ButtonLink href={INTERNSHIPS_PAGE.cta.primary.href}>{INTERNSHIPS_PAGE.cta.primary.label}</ButtonLink>
                  <ButtonLink href={INTERNSHIPS_PAGE.cta.secondary.href} variant="secondary">{INTERNSHIPS_PAGE.cta.secondary.label}</ButtonLink>
                </div>
              </div>
            </Section>
          ),
        },
      ])}
    </>
  );
}
