import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FAQAccordion } from "@/components/FAQAccordion";
import { InView } from "@/components/InView";
import { BatchList, CurriculumAccordion, ProgramSnapshot } from "@/components/ProgramParts";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { StickySubnav } from "@/components/StickySubnav";
import { TrackOnMount } from "@/components/TrackOnMount";
import { Badge, Breadcrumb, ButtonLink, PageHero, Section, SectionHeader, Tag } from "@/components/ui";
import { SITE, whatsappHref } from "@/content/site";
import { getPublishedProgram } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

// No pages are prerendered at build (programs come from the database), but with this each program page is generated on first visit and then cached.
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getPublishedProgram((await params).slug);
  if (!p) return {};
  return pageMeta(p.seoTitle || p.title, p.seoDescription || p.summary || SITE.description, `/programs/${p.slug}`);
}

export default async function ProgramPage({ params }: Params) {
  const p = await getPublishedProgram((await params).slug);
  if (!p) notFound();

  const applyHref = `/apply?program=${encodeURIComponent(p.slug)}`;
  const wa = whatsappHref(`Hi, I'd like to know more about the ${p.title} program at ${SITE.name}.`);
  const paragraphs = p.overview.split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);
  const facts = ([["Who it is for", p.targetAudience], ["Prerequisites", p.prerequisites], ["Eligibility", p.eligibility]] as const).filter(([, v]) => v);
  const faqs = p.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer }));

  const items: (RhythmItem & { label: string })[] = [];
  if (paragraphs.length || facts.length) items.push({
    key: "overview", label: "Overview",
    render: (theme) => (
      <Section key="overview" id="overview" theme={theme} labelledBy="overview-title">
        <SectionHeader id="overview-title" title="Overview." />
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{paragraphs.map((t, i) => <p key={i}>{t}</p>)}</div>
          {facts.length > 0 && (
            <dl className="space-y-6">
              {facts.map(([k, v]) => (
                <div key={k} className="border-t-2 border-ink pt-4">
                  <dt className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{k}</dt>
                  <dd className="mt-2 whitespace-pre-line text-[17px]">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Section>
    ),
  });
  if (p.modules.length) items.push({
    key: "curriculum", label: "Curriculum",
    render: (theme) => (
      <Section key="curriculum" id="curriculum" theme={theme} labelledBy="curriculum-title">
        <SectionHeader id="curriculum-title" title="Curriculum." lead={`${p.modules.length} ${p.modules.length === 1 ? "module" : "modules"}, each with its topics, tools and what you produce.`} />
        <div className="max-w-4xl"><CurriculumAccordion modules={p.modules} /></div>
      </Section>
    ),
  });
  if (p.outcomes.length || p.tools.length) items.push({
    key: "outcomes", label: "Outcomes",
    render: (theme) => (
      <Section key="outcomes" id="outcomes" theme={theme} labelledBy="outcomes-title">
        <SectionHeader id="outcomes-title" title="Outcomes." lead={p.outcomes.length ? "By the end of the program you will be able to:" : undefined} />
        <InView threshold={0.1}>
          {p.outcomes.length > 0 && (
            <ul className="reveal grid max-w-4xl gap-x-12 gap-y-4 sm:grid-cols-2">
              {p.outcomes.map((o) => <li key={o} className="flex gap-4 text-lg leading-snug"><span aria-hidden className="mt-2 size-2.5 shrink-0 bg-brand-logo" />{o}</li>)}
            </ul>
          )}
          {p.tools.length > 0 && (
            <div className="reveal mt-12" style={{ ["--d" as string]: ".1s" }}>
              <h3 className="text-sm font-semibold text-muted">Tools you will use</h3>
              <ul className="mt-3 flex flex-wrap gap-2">{p.tools.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>
            </div>
          )}
        </InView>
      </Section>
    ),
  });
  if (p.batches.length || p.feeText || p.feeInclusions) items.push({
    key: "schedule", label: "Schedule and fees",
    render: (theme) => (
      <Section key="schedule" id="schedule" theme={theme} labelledBy="schedule-title">
        <SectionHeader id="schedule-title" title="Schedule and fees." />
        {p.batches.length > 0 ? <BatchList batches={p.batches} /> : <p className="max-w-xl text-lg text-muted">No batch dates are published yet. Apply and the team will tell you when the next one opens.</p>}
        {(p.feeText || p.feeInclusions) && (
          <div className="mt-10 max-w-2xl border-t-2 border-ink pt-5">
            {p.feeText && <p className="text-lg"><span className="font-semibold">Fee:</span> {p.feeText}</p>}
            {p.feeInclusions && <p className="mt-2 whitespace-pre-line text-muted"><span className="font-semibold text-ink">Included:</span> {p.feeInclusions}</p>}
          </div>
        )}
      </Section>
    ),
  });
  if (faqs.length) items.push({
    key: "faq", label: "FAQ",
    render: (theme) => (
      <Section key="faq" id="faq" theme={theme} labelledBy="faq-title">
        <SectionHeader id="faq-title" title="Questions." />
        <div className="max-w-3xl"><FAQAccordion items={faqs} /></div>
      </Section>
    ),
  });
  items.push({
    key: "apply", label: "Apply",
    render: (theme) => (
      <Section key="apply" id="apply" theme={theme} labelledBy="apply-title">
        <InView threshold={0.2}>
          <div className="mx-auto max-w-4xl text-center">
            <h2 id="apply-title" className="reveal display text-5xl sm:text-7xl lg:text-8xl">Ready to join?</h2>
            <p className="reveal mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl" style={{ ["--d" as string]: ".1s" }}>Send your details for {p.title} and the team will get in touch.</p>
            <div className="reveal mt-9 flex flex-wrap justify-center gap-3" style={{ ["--d" as string]: ".2s" }}>
              <ButtonLink href={applyHref} event="click_apply_now" eventProps={{ cta_id: "program_closing", program_slug: p.slug }}>Apply now</ButtonLink>
              {wa
                ? <ButtonLink href={wa} variant="secondary" event="whatsapp_click" eventProps={{ cta_id: "program_closing", program_slug: p.slug }}>Ask on WhatsApp</ButtonLink>
                : <ButtonLink href="/contact" variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "program_closing", program_slug: p.slug }}>Ask a question</ButtonLink>}
            </div>
          </div>
        </InView>
      </Section>
    ),
  });

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Course", name: p.title, description: p.summary || p.overview.slice(0, 200),
    provider: { "@type": "Organization", name: SITE.parent.legalName, url: SITE.parent.url },
  };

  return (
    <>
      <TrackOnMount event="view_program" programSlug={p.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <StickySubnav items={items.map((i) => ({ id: i.key, label: i.label }))} applyHref={applyHref} />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Programs", href: "/programs" }, { label: p.title }]} />
      <PageHero
        title={p.title} lead={p.summary || undefined}
        footer={<><ProgramSnapshot program={p} />{p.isSample && <p className="mt-6"><Badge>Sample</Badge></p>}</>}
      >
        <ButtonLink href={applyHref} event="click_apply_now" eventProps={{ cta_id: "program_hero", program_slug: p.slug }}>Apply now</ButtonLink>
        <ButtonLink href="/contact" variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "program_hero", program_slug: p.slug }}>Ask a question</ButtonLink>
      </PageHero>
      {rhythm(items)}
    </>
  );
}
