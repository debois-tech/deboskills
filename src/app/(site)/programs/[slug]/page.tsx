import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FAQAccordion } from "@/components/FAQAccordion";
import { InView } from "@/components/InView";
import { MentorCard, StoryCard } from "@/components/PeopleCards";
import { BatchList, CurriculumAccordion, ProgramSnapshot } from "@/components/ProgramParts";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { StickySubnav } from "@/components/StickySubnav";
import { TrackOnMount } from "@/components/TrackOnMount";
import { Badge, Breadcrumb, ButtonLink, PageHero, Section, SectionHeader, Tag } from "@/components/ui";
import { CERT_ISSUER_NOTE } from "@/content/pages";
import { SITE } from "@/content/site";
import { getSiteSettings, waLink } from "@/lib/data/site";
import { mediaUrl } from "@/lib/admin/media";
import { getProgramPeople, getPublishedProgram } from "@/lib/data/public";
import { CERT_RELATIONSHIP_LABEL } from "@/lib/data/types";
import { formatDate, paragraphs, priceOf } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

// No pages are prerendered at build (programs come from the database), but with this each program page is generated on first visit and then cached.
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getPublishedProgram((await params).slug);
  if (!p) return {};
  return { ...pageMeta(p.seoTitle || p.title, p.seoDescription || p.summary || SITE.description, `/programs/${p.slug}`), ...(p.socialImagePath ? { openGraph: { images: [mediaUrl(p.socialImagePath)] } } : {}) };
}

export default async function ProgramPage({ params }: Params) {
  const { slug } = await params;
  const [p, { mentors, stories }, site] = await Promise.all([getPublishedProgram(slug), getProgramPeople(slug), getSiteSettings()]);
  if (!p) notFound();

  const applyHref = `/apply?program=${encodeURIComponent(p.slug)}`;
  const wa = site.whatsappEnabled ? waLink(site.whatsappNumber, `Hi, I'd like to know more about the ${p.title} program at ${SITE.name}.`) : "";
  const overview = paragraphs(p.overview);
  const facts = ([["Who should join", p.targetAudience], ["Prerequisites", p.prerequisites], ["Eligibility", p.eligibility]] as const).filter(([, v]) => v);
  const faqs = p.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer }));
  const price = priceOf(p);
  const banner = mediaUrl(p.bannerPath);

  const items: (RhythmItem & { label: string })[] = [];
  if (overview.length || facts.length) items.push({
    key: "overview", label: "Overview",
    render: (theme) => (
      <Section key="overview" id="overview" theme={theme} labelledBy="overview-title">
        <SectionHeader id="overview-title" title="Overview." />
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{overview.map((t, i) => <p key={i}>{t}</p>)}</div>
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
              <h3 className="text-sm font-semibold text-muted">Tools and technologies</h3>
              <ul className="mt-3 flex flex-wrap gap-2">{p.tools.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>
            </div>
          )}
        </InView>
      </Section>
    ),
  });
  if (p.projects.length) items.push({
    key: "projects", label: "Projects",
    render: (theme) => (
      <Section key="projects" id="projects" theme={theme} labelledBy="projects-title">
        <SectionHeader id="projects-title" title="Hands-on projects." lead="What you will build along the way." />
        <ul className="grid max-w-4xl gap-x-12 gap-y-4 sm:grid-cols-2">
          {p.projects.map((o) => <li key={o} className="flex gap-4 text-lg leading-snug"><span aria-hidden className="mt-2 size-2.5 shrink-0 bg-brand-logo" />{o}</li>)}
        </ul>
      </Section>
    ),
  });
  if (p.certifications.length) items.push({
    key: "certifications", label: "Certifications",
    render: (theme) => (
      <Section key="certifications" id="certifications" theme={theme} labelledBy="certifications-title">
        <SectionHeader id="certifications-title" title="Certifications and credentials." lead={CERT_ISSUER_NOTE} />
        <ul className="grid max-w-4xl gap-4 sm:grid-cols-2">
          {p.certifications.map((c) => (
            <li key={c.slug} className="rounded-[var(--radius)] border border-line bg-wash p-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-brand-text">{CERT_RELATIONSHIP_LABEL[c.relationship]}</p>
              <h3 className="display mt-3 text-2xl sm:text-3xl"><Link href={`/certifications/${c.slug}`} className="underline-offset-4 hover:underline">{c.name}</Link></h3>
              <p className="mt-2 text-muted">{c.providerName ? `Issued by ${c.providerName}.` : "Issued by its provider."}</p>
            </li>
          ))}
        </ul>
      </Section>
    ),
  });
  if (p.methodology) items.push({
    key: "methodology", label: "How it is taught",
    render: (theme) => (
      <Section key="methodology" id="methodology" theme={theme} labelledBy="methodology-title">
        <SectionHeader id="methodology-title" title="How it is taught." />
        <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{paragraphs(p.methodology).map((t, i) => <p key={i}>{t}</p>)}</div>
      </Section>
    ),
  });
  if (p.batches.length || price || p.feeInclusions || p.installmentText || p.paymentInstructions || p.registrationDeadline) items.push({
    key: "schedule", label: "Schedule and fees",
    render: (theme) => (
      <Section key="schedule" id="schedule" theme={theme} labelledBy="schedule-title">
        <SectionHeader id="schedule-title" title="Schedule and fees." />
        {p.batches.length > 0 ? <BatchList batches={p.batches} applyHref={applyHref} /> : <p className="max-w-xl text-lg text-muted">No batch dates are published yet. You can still apply and say which program you want.</p>}
        {(price || p.feeInclusions || p.installmentText || p.paymentInstructions || p.registrationDeadline) && (
          <dl className="mt-10 grid max-w-3xl gap-6 border-t-2 border-ink pt-5">
            {price && <div><dt className="font-semibold">Fee</dt><dd className="mt-1 text-lg">{price.pay}{price.list && <span className="ml-2 text-muted line-through"><span className="sr-only">Was </span>{price.list}</span>}</dd></div>}
            {p.feeInclusions && <div><dt className="font-semibold">Included</dt><dd className="mt-1 whitespace-pre-line text-muted">{p.feeInclusions}</dd></div>}
            {p.installmentText && <div><dt className="font-semibold">Instalments</dt><dd className="mt-1 whitespace-pre-line text-muted">{p.installmentText}</dd></div>}
            {p.paymentInstructions && <div><dt className="font-semibold">How to pay</dt><dd className="mt-1 whitespace-pre-line text-muted">{p.paymentInstructions}</dd></div>}
            {p.registrationDeadline && <div><dt className="font-semibold">Register by</dt><dd className="mt-1 text-muted">{formatDate(p.registrationDeadline)}</dd></div>}
          </dl>
        )}
      </Section>
    ),
  });
  if (mentors.length) items.push({
    key: "mentors", label: "Mentors",
    render: (theme) => (
      <Section key="mentors" id="mentors" theme={theme} labelledBy="mentors-title">
        <SectionHeader id="mentors-title" title="Your mentors." />
        <ul className="grid items-stretch gap-6 md:grid-cols-2">{mentors.map((m) => <li key={m.id} className="flex flex-col [&>*]:flex-1"><MentorCard mentor={m} /></li>)}</ul>
      </Section>
    ),
  });
  if (stories.length) items.push({
    key: "stories", label: "Student stories",
    render: (theme) => (
      <Section key="stories" id="stories" theme={theme} labelledBy="stories-title">
        <SectionHeader id="stories-title" title="Student stories." lead="What students say about this program." />
        <ul className="grid items-stretch gap-6 md:grid-cols-2">{stories.map((s) => <li key={s.id} className="flex flex-col [&>*]:flex-1"><StoryCard story={s} /></li>)}</ul>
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
            <p className="reveal mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl" style={{ ["--d" as string]: ".1s" }}>Send your details for {p.title}.</p>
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
        footer={<>
          {banner && <Image src={banner} alt="" width={1200} height={400} priority className="mb-10 aspect-[3/1] w-full rounded-[var(--radius)] object-cover" />}
          <ProgramSnapshot program={p} />{p.isSample && <p className="mt-6"><Badge>Sample</Badge></p>}
        </>}
      >
        <ButtonLink href={applyHref} event="click_apply_now" eventProps={{ cta_id: "program_hero", program_slug: p.slug }}>Apply now</ButtonLink>
        <ButtonLink href="/contact" variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "program_hero", program_slug: p.slug }}>Ask a question</ButtonLink>
      </PageHero>
      {rhythm(items)}
    </>
  );
}
