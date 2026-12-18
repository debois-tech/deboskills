import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CertAction } from "@/components/bento/Actions";
import { FAQAccordion } from "@/components/FAQAccordion";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { StickySubnav } from "@/components/StickySubnav";
import { Breadcrumb, ButtonLink, PageHero, Section, SectionHeader, Tag } from "@/components/ui";
import { CERT_ISSUER_NOTE } from "@/content/pages";
import { SITE } from "@/content/site";
import { mediaUrl } from "@/lib/admin/media";
import { getPublishedCertification } from "@/lib/data/public";
import { CERT_RELATIONSHIP_LABEL } from "@/lib/data/types";
import { paragraphs } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { paidPrice } from "@/lib/student/items";

type Params = { params: Promise<{ slug: string }> };

// Generated on first visit, then cached (certifications come from the database).
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const c = await getPublishedCertification((await params).slug);
  if (!c) return {};
  return pageMeta(c.seoTitle || `${c.name} preparation`, c.seoDescription || c.summary || SITE.description, `/certifications/${c.slug}`);
}

export default async function CertificationPage({ params }: Params) {
  const c = await getPublishedCertification((await params).slug);
  if (!c) notFound();

  const enquireHref = `/apply?certification=${encodeURIComponent(c.slug)}`;
  const issuer = c.provider?.name ?? "";
  const badge = mediaUrl(c.badgePath), banner = mediaUrl(c.bannerPath);
  const description = paragraphs(c.description);
  const faqs = c.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer }));
  const examFacts = ([["Exam code", c.examCode], ["Duration", c.examDuration], ["Format", c.examFormat], ["Official exam fee", c.officialExamFee], ["Validity and renewal", c.validity]] as const).filter(([, v]) => v);
  const offers = [
    [c.prepAvailable, "Preparation available"], [c.examGuidance, "Exam guidance"], [c.examFeeIncluded, "Exam fee included"], [c.practiceTests, "Practice tests included"],
  ].filter(([on]) => on).map(([, label]) => label as string);

  const items: (RhythmItem & { label: string })[] = [];
  if (description.length || c.skills.length || c.intendedAudience || c.prerequisites) items.push({
    key: "overview", label: "Overview",
    render: (theme) => (
      <Section key="overview" id="overview" theme={theme} labelledBy="overview-title">
        <SectionHeader id="overview-title" title="Overview." />
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{description.map((t, i) => <p key={i}>{t}</p>)}</div>
          <div className="space-y-6">
            {c.intendedAudience && <div className="border-t-2 border-ink pt-4"><h3 className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">Who it is for</h3><p className="mt-2 whitespace-pre-line text-[17px]">{c.intendedAudience}</p></div>}
            {c.prerequisites && <div className="border-t-2 border-ink pt-4"><h3 className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">Recommended prerequisites</h3><p className="mt-2 whitespace-pre-line text-[17px]">{c.prerequisites}</p></div>}
          </div>
        </div>
        {c.skills.length > 0 && (
          <div className="mt-12">
            <h3 className="text-sm font-semibold text-muted">Skills covered</h3>
            <ul className="mt-3 grid max-w-4xl gap-x-12 gap-y-3 sm:grid-cols-2">{c.skills.map((s) => <li key={s} className="flex gap-4 text-lg leading-snug"><span aria-hidden className="mt-2 size-2.5 shrink-0 bg-brand-logo" />{s}</li>)}</ul>
          </div>
        )}
      </Section>
    ),
  });
  if (examFacts.length || c.examDomains.length || c.officialUrl || c.docsUrl) items.push({
    key: "exam", label: "The exam",
    render: (theme) => (
      <Section key="exam" id="exam" theme={theme} labelledBy="exam-title">
        <SectionHeader id="exam-title" title="The exam." lead={issuer ? `Details come from ${issuer}. Check the official pages for the latest requirements and pricing.` : "Check the provider's official pages for the latest requirements and pricing."} />
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          {examFacts.length > 0 && (
            <dl className="space-y-5">
              {examFacts.map(([k, v]) => <div key={k} className="border-t-2 border-ink pt-4"><dt className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{k}</dt><dd className="mt-2 text-[17px]">{v}</dd></div>)}
            </dl>
          )}
          {c.examDomains.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted">Exam domains</h3>
              <ol className="mt-3 space-y-2">{c.examDomains.map((d, i) => <li key={d} className="flex gap-4 text-lg leading-snug"><span className="font-mono text-sm font-semibold text-brand-text">{String(i + 1).padStart(2, "0")}</span>{d}</li>)}</ol>
            </div>
          )}
        </div>
        {(c.officialUrl || c.docsUrl) && (
          <p className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-lg">
            {c.officialUrl && <a href={c.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Official certification page<span className="sr-only"> (opens in a new tab)</span></a>}
            {c.docsUrl && <a href={c.docsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Official documentation<span className="sr-only"> (opens in a new tab)</span></a>}
          </p>
        )}
      </Section>
    ),
  });
  items.push({
    key: "pathway", label: "Preparation at DeboSkills",
    render: (theme) => (
      <Section key="pathway" id="pathway" theme={theme} labelledBy="pathway-title">
        <SectionHeader id="pathway-title" title="Preparation at DeboSkills." lead={CERT_ISSUER_NOTE} />
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div className="max-w-2xl space-y-5 text-lg leading-relaxed">
            {offers.length > 0 && <ul aria-label="What DeboSkills offers" className="flex flex-wrap gap-2">{offers.map((o) => <li key={o}><Tag>{o}</Tag></li>)}</ul>}
            {paragraphs(c.trainingDetails).map((t, i) => <p key={`t${i}`}>{t}</p>)}
            {c.studyResources && <div><h3 className="text-sm font-semibold text-muted">Study resources</h3>{paragraphs(c.studyResources).map((t, i) => <p key={`s${i}`} className="mt-2">{t}</p>)}</div>}
            {offers.length === 0 && !c.trainingDetails && <p className="text-muted">The preparation offering for this certification is being finalised. Ask us what is planned.</p>}
          </div>
          {c.programs.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted">Programs that prepare for it</h3>
              <ul className="mt-3 space-y-4">
                {c.programs.map((p) => (
                  <li key={p.slug} className="border-t-2 border-ink pt-4">
                    <Link href={`/programs/${p.slug}`} className="display text-2xl underline-offset-4 hover:underline">{p.title}</Link>
                    <p className="mt-1 text-sm text-muted">{CERT_RELATIONSHIP_LABEL[p.relationship]}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Section>
    ),
  });
  items.push({
    key: "registration", label: "Exam registration",
    render: (theme) => (
      <Section key="registration" id="registration" theme={theme} labelledBy="registration-title">
        <SectionHeader id="registration-title" title="Exam registration." />
        <div className="max-w-2xl space-y-4 text-lg leading-relaxed">
          <p>{issuer ? `You register for the exam with ${issuer}, not with DeboSkills.` : "You register for the exam with the provider, not with DeboSkills."} {c.examFeeIncluded ? "The exam fee or voucher is included in the DeboSkills offering described above." : "Unless the offering above says the exam fee is included, the exam fee is paid separately to the provider."}</p>
          {c.officialUrl && <p><a href={c.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Register through the official page<span className="sr-only"> (opens in a new tab)</span></a></p>}
        </div>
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
    key: "enquire", label: "Enquire",
    render: (theme) => (
      <Section key="enquire" id="enquire" theme={theme} labelledBy="enquire-title">
        <div className="mx-auto max-w-4xl text-center">
          <h2 id="enquire-title" className="display text-5xl sm:text-7xl lg:text-8xl">Ready to prepare?</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">Ask about {c.name} to find out about its preparation pathway.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink href={enquireHref} event="click_enquire_now" eventProps={{ cta_id: "certification_closing" }}>Ask about this certification</ButtonLink>
            <ButtonLink href="/programs" variant="secondary">Explore programs</ButtonLink>
          </div>
        </div>
      </Section>
    ),
  });

  return (
    <>
      <StickySubnav items={items.map((i) => ({ id: i.key, label: i.label }))} applyHref={`/signup?next=${encodeURIComponent(`/certifications/${c.slug}`)}`} />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Certifications", href: "/certifications" }, { label: c.name }]} />
      <PageHero
        title={c.name} lead={c.summary || undefined}
        footer={<>
          <div className="flex flex-wrap items-center gap-5 border-t border-line pt-6">
            {badge && <Image src={badge} alt={`${c.name} badge`} width={96} height={96} className="size-24 object-contain" />}
            <div>
              <p className="text-lg font-semibold">{issuer ? `Issued by ${issuer}` : "Issued by its provider"}</p>
              <p className="mt-1 max-w-xl text-sm text-muted">{CERT_ISSUER_NOTE}</p>
              {c.category && <p className="mt-3"><Tag>{c.category}</Tag></p>}
            </div>
          </div>
          {banner && <Image src={banner} alt="" width={1200} height={400} priority className="mt-8 aspect-[3/1] w-full rounded-[var(--radius)] object-cover" />}
        </>}
      >
        <CertAction id={c.id} slug={c.slug} paid={c.isPaid} price={c.isPaid && c.price ? paidPrice(c) : ""} talkOnly={c.talkToUs} talkHref={enquireHref} />
        {!c.talkToUs && !(c.isPaid && c.price) && <ButtonLink href={enquireHref} variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "certification_hero" }}>Ask about this certification</ButtonLink>}
      </PageHero>
      {rhythm(items)}
    </>
  );
}
