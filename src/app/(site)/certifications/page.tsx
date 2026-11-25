import Link from "next/link";
import { CertificationCard } from "@/components/CertificationCard";
import { FAQAccordion } from "@/components/FAQAccordion";
import { InView } from "@/components/InView";
import { ProgramCard } from "@/components/ProgramCard";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { StepRail } from "@/components/StepRail";
import { ButtonLink, PageHero, Section, SectionHeader } from "@/components/ui";
import { CERTIFICATIONS_PAGE, DEFAULT_FAQS } from "@/content/pages";
import { getGlobalFaqs, getPublishedCertifications, getPublishedPrograms } from "@/lib/data/public";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Certifications", "Prepare for globally recognised technology certifications with DeboSkills. Each certification is issued by its provider.", "/certifications"); }

const field = "mt-1 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink";
const lbl = "block text-sm font-semibold";

// Filters live in the URL (?provider=&domain=), so the page works without JavaScript and results can be shared.
export default async function CertificationsPage({ searchParams }: { searchParams: Promise<{ provider?: string; domain?: string }> }) {
  const { provider = "", domain = "" } = await searchParams;
  const [certs, programs, faqs] = await Promise.all([getPublishedCertifications(), getPublishedPrograms(), getGlobalFaqs()]);
  const shown = certs.filter((c) => (!provider || c.provider?.slug === provider) && (!domain || c.categorySlug === domain));
  const featured = certs.filter((c) => c.isFeatured);
  const providers = [...new Map(certs.filter((c) => c.provider).map((c) => [c.provider!.slug, c.provider!.name])).entries()];
  const domains = [...new Map(certs.filter((c) => c.categorySlug).map((c) => [c.categorySlug, c.category])).entries()];
  const prep = programs.filter((p) => p.certifications.length > 0);
  const faqItems = (faqs.length ? faqs : DEFAULT_FAQS).slice(0, 5);
  const filtered = Boolean(provider || domain);

  const items: RhythmItem[] = [];
  if (featured.length && !filtered) items.push({
    key: "featured",
    render: (theme) => (
      <Section key="featured" theme={theme} labelledBy="featured-title">
        <SectionHeader id="featured-title" title={CERTIFICATIONS_PAGE.featured.title} />
        <InView threshold={0.05}><div className="reveal grid gap-6 md:grid-cols-2">{featured.map((c) => <CertificationCard key={c.slug} cert={c} />)}</div></InView>
      </Section>
    ),
  });
  items.push({
    key: "all",
    render: (theme) => (
      <Section key="all" theme={theme} labelledBy="all-title">
        <SectionHeader id="all-title" title={CERTIFICATIONS_PAGE.all.title} />
        {(providers.length > 1 || domains.length > 1) && (
          <form method="get" aria-label="Filter certifications" className="mb-10 grid gap-4 border-t-2 border-ink pt-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            {providers.length > 1 && <div><label htmlFor="provider" className={lbl}>{CERTIFICATIONS_PAGE.all.providerLabel}</label>
              <select id="provider" name="provider" defaultValue={provider} className={field}><option value="">All providers</option>{providers.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}</select></div>}
            {domains.length > 1 && <div><label htmlFor="domain" className={lbl}>{CERTIFICATIONS_PAGE.all.domainLabel}</label>
              <select id="domain" name="domain" defaultValue={domain} className={field}><option value="">All domains</option>{domains.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}</select></div>}
            <div className="flex flex-wrap items-center gap-4">
              <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-glow px-7 py-3 font-semibold text-forest transition-colors hover:bg-glow-hi">Show</button>
              {filtered && <Link href="/certifications" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Clear</Link>}
            </div>
          </form>
        )}
        {shown.length ? (
          <InView threshold={0.05}><div className="reveal grid gap-6 md:grid-cols-2">{shown.map((c) => <CertificationCard key={c.slug} cert={c} />)}</div></InView>
        ) : (
          <div className="max-w-2xl border-t-2 border-ink pt-6">
            <h3 className="display text-3xl sm:text-4xl">{certs.length ? CERTIFICATIONS_PAGE.noMatch.title : CERTIFICATIONS_PAGE.empty.title}</h3>
            <p className="mt-3 text-lg text-muted">{certs.length ? CERTIFICATIONS_PAGE.noMatch.body : CERTIFICATIONS_PAGE.empty.body}</p>
            <div className="mt-6"><ButtonLink href={certs.length ? "/certifications" : "/contact"} variant="secondary">{certs.length ? "Clear filters" : "Ask a question"}</ButtonLink></div>
          </div>
        )}
      </Section>
    ),
  });
  if (prep.length) items.push({
    key: "programs",
    render: (theme) => (
      <Section key="programs" theme={theme} labelledBy="programs-title">
        <SectionHeader id="programs-title" title={CERTIFICATIONS_PAGE.programs.title} lead={CERTIFICATIONS_PAGE.programs.lead} />
        <InView threshold={0.05}><div className="reveal grid gap-6 md:grid-cols-2">{prep.map((p) => <ProgramCard key={p.slug} program={p} />)}</div></InView>
      </Section>
    ),
  });
  items.push(
    {
      key: "how",
      render: (theme) => (
        <Section key="how" theme={theme} labelledBy="how-title">
          <SectionHeader id="how-title" title={CERTIFICATIONS_PAGE.how.title} />
          <StepRail steps={CERTIFICATIONS_PAGE.how.steps} />
        </Section>
      ),
    },
    {
      key: "faq",
      render: (theme) => (
        <Section key="faq" theme={theme} labelledBy="faq-title">
          <SectionHeader id="faq-title" title="Common questions." />
          <div className="max-w-3xl"><FAQAccordion items={faqItems} /></div>
        </Section>
      ),
    },
    {
      key: "cta",
      render: (theme) => (
        <Section key="cta" theme={theme} labelledBy="cta">
          <div className="mx-auto max-w-4xl text-center">
            <h2 id="cta" className="display text-5xl sm:text-7xl lg:text-8xl">{CERTIFICATIONS_PAGE.cta.title}</h2>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{CERTIFICATIONS_PAGE.cta.lead}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <ButtonLink href={CERTIFICATIONS_PAGE.cta.primary.href} event="click_enquire_now" eventProps={{ cta_id: "certifications_closing" }}>{CERTIFICATIONS_PAGE.cta.primary.label}</ButtonLink>
              <ButtonLink href={CERTIFICATIONS_PAGE.cta.secondary.href} variant="secondary">{CERTIFICATIONS_PAGE.cta.secondary.label}</ButtonLink>
            </div>
          </div>
        </Section>
      ),
    },
  );

  return (
    <>
      <PageHero title={CERTIFICATIONS_PAGE.title} lead={CERTIFICATIONS_PAGE.lead} />
      {rhythm(items)}
    </>
  );
}
