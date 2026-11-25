import { FAQAccordion } from "@/components/FAQAccordion";
import { Hero } from "@/components/Hero";
import { InView } from "@/components/InView";
import { ProgramCard } from "@/components/ProgramCard";
import { rhythm } from "@/components/rhythm";
import { StepRail } from "@/components/StepRail";
import { ButtonLink, Section, SectionHeader } from "@/components/ui";
import { DEFAULT_FAQS, HOME } from "@/content/pages";
import { getGlobalFaqs, getPublishedPrograms } from "@/lib/data/public";

export default async function HomePage() {
  const [programs, faqs] = await Promise.all([getPublishedPrograms(), getGlobalFaqs()]);
  const faqItems = faqs.length ? faqs : DEFAULT_FAQS;
  const featuredFirst = [...programs].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));

  // Five sections after the hero: tones alternate white, black, white, black, white (see rhythm()).
  const sections = rhythm([
    {
      key: "programs",
      render: (theme) => (
        <Section key="programs" theme={theme} labelledBy="programs">
          <SectionHeader id="programs" title={HOME.programs.title} lead={HOME.programs.lead} />
          {programs.length ? (
            <InView threshold={0.1}>
              <div className="reveal grid gap-6 md:grid-cols-2">
                {featuredFirst.slice(0, 4).map((p) => <ProgramCard key={p.slug} program={p} />)}
              </div>
              {programs.length > 4 && <div className="mt-10"><ButtonLink href="/programs" variant="secondary">See all programs</ButtonLink></div>}
            </InView>
          ) : (
            <div className="max-w-2xl border-t-2 border-ink pt-6">
              <h3 className="display text-3xl sm:text-4xl">{HOME.programs.empty.title}</h3>
              <p className="mt-3 text-lg text-muted">{HOME.programs.empty.body}</p>
              <div className="mt-6"><ButtonLink href="/apply">Share your details</ButtonLink></div>
            </div>
          )}
        </Section>
      ),
    },
    {
      key: "method",
      render: (theme) => (
        <Section key="method" theme={theme} labelledBy="method">
          <SectionHeader id="method" title={HOME.method.title} />
          <StepRail steps={HOME.method.steps} />
        </Section>
      ),
    },
    {
      key: "why",
      render: (theme) => (
        <Section key="why" theme={theme} labelledBy="why">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHeader id="why" title={HOME.why.title} />
            </div>
            <InView threshold={0.1}>
              <ul>
                {HOME.why.items.map((it, i) => (
                  <li key={it.name} className="reveal border-t-2 border-ink py-7 first:border-t-2 sm:py-9" style={{ ["--d" as string]: `${Math.min(i, 6) * 0.08}s` }}>
                    <h3 className="display text-2xl sm:text-3xl">{it.name}</h3>
                    <p className="mt-2 max-w-xl text-lg leading-relaxed text-muted">{it.body}</p>
                  </li>
                ))}
              </ul>
            </InView>
          </div>
        </Section>
      ),
    },
    {
      key: "faq",
      render: (theme) => (
        <Section key="faq" theme={theme} labelledBy="faq">
          <SectionHeader id="faq" title={HOME.faq.title} />
          <div className="max-w-3xl"><FAQAccordion items={faqItems.slice(0, 5)} /></div>
        </Section>
      ),
    },
    {
      key: "cta",
      render: (theme) => (
        <Section key="cta" theme={theme} labelledBy="cta">
          <InView threshold={0.2}>
            <div className="mx-auto max-w-4xl text-center">
              <h2 id="cta" className="reveal display text-5xl sm:text-7xl lg:text-8xl">{HOME.cta.title}</h2>
              <p className="reveal mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl" style={{ ["--d" as string]: ".1s" }}>{HOME.cta.lead}</p>
              <div className="reveal mt-9 flex flex-wrap justify-center gap-3" style={{ ["--d" as string]: ".2s" }}>
                <ButtonLink href={HOME.cta.primary.href} event="click_apply_now" eventProps={{ cta_id: "closing" }}>{HOME.cta.primary.label}</ButtonLink>
                <ButtonLink href={HOME.cta.secondary.href} variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "closing" }}>{HOME.cta.secondary.label}</ButtonLink>
              </div>
            </div>
          </InView>
        </Section>
      ),
    },
  ]);

  return (
    <>
      <Hero />
      {sections}
    </>
  );
}
