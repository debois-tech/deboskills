import Link from "next/link";
import { FAQAccordion } from "@/components/FAQAccordion";
import { InView } from "@/components/InView";
import { ProgramCard } from "@/components/ProgramCard";
import { rhythm } from "@/components/rhythm";
import { StepRail } from "@/components/StepRail";
import { ButtonLink, PageHero, Section, SectionHeader } from "@/components/ui";
import { DEFAULT_FAQS, HOME, PROGRAMS_PAGE } from "@/content/pages";
import { filterPrograms, getGlobalFaqs, getPublishedPrograms, hasFilters, parseProgramFilters } from "@/lib/data/public";
import { LEVEL_LABEL, MODE_LABEL, SKILL_LEVELS, DELIVERY_MODES } from "@/lib/data/types";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Programs", "Practical, project-based technology programs from DeboSkills. Open one to see the curriculum, tools and schedule.", "/programs"); }

const field = "mt-1 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink";
const lbl = "block text-sm font-semibold";

// Filters live in the URL (?category=&tech=&level=&mode=&open=1), so the page works without JavaScript and results can be shared.
export default async function ProgramsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = parseProgramFilters(await searchParams);
  const [all, faqs] = await Promise.all([getPublishedPrograms(), getGlobalFaqs()]);
  const shown = filterPrograms(all, f).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.title.localeCompare(b.title));

  const categories = [...new Map(all.filter((p) => p.categorySlug).map((p) => [p.categorySlug, p.category])).entries()];
  const techs = [...new Set(all.flatMap((p) => p.tools))].sort((a, b) => a.localeCompare(b));
  const levels = SKILL_LEVELS.filter((l) => all.some((p) => p.level === l));
  const modes = DELIVERY_MODES.filter((m) => all.some((p) => p.mode === m || p.batches.some((b) => b.mode === m)));
  const showFilters = all.length > 1 && (categories.length > 0 || techs.length > 0 || levels.length > 1 || modes.length > 1);
  const faqItems = (faqs.length ? faqs : DEFAULT_FAQS).slice(0, 5);

  return (
    <>
      <PageHero title={PROGRAMS_PAGE.title} lead={PROGRAMS_PAGE.lead} />
      {rhythm([
        {
          key: "list",
          render: (theme) => (
            <Section key="list" theme={theme} labelledBy="program-list-title">
              <h2 id="program-list-title" className="sr-only">{hasFilters(f) ? "Matching programs" : "All programs"}</h2>
              {showFilters && (
                <form method="get" aria-label="Filter programs" className="mb-10 grid gap-4 border-t-2 border-ink pt-6 sm:grid-cols-2 lg:grid-cols-4">
                  {categories.length > 0 && (
                    <div><label htmlFor="category" className={lbl}>Category</label>
                      <select id="category" name="category" defaultValue={f.category} className={field}><option value="">All categories</option>{categories.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}</select></div>
                  )}
                  {techs.length > 0 && (
                    <div><label htmlFor="tech" className={lbl}>Technology</label>
                      <select id="tech" name="tech" defaultValue={f.tech} className={field}><option value="">Any technology</option>{techs.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
                  )}
                  {levels.length > 1 && (
                    <div><label htmlFor="level" className={lbl}>Level</label>
                      <select id="level" name="level" defaultValue={f.level} className={field}><option value="">Any level</option>{levels.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}</select></div>
                  )}
                  {modes.length > 1 && (
                    <div><label htmlFor="mode" className={lbl}>Delivery</label>
                      <select id="mode" name="mode" defaultValue={f.mode} className={field}><option value="">Any format</option>{modes.map((m) => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}</select></div>
                  )}
                  <label className="flex min-h-11 items-center gap-3 font-semibold sm:col-span-2 lg:col-span-4"><input type="checkbox" name="open" value="1" defaultChecked={f.open} className="size-5 accent-[var(--brand)]" />{PROGRAMS_PAGE.openLabel}</label>
                  <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-4">
                    <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-glow px-7 py-3 font-semibold text-forest transition-colors hover:bg-glow-hi">Show programs</button>
                    {hasFilters(f) && <Link href="/programs" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Clear filters</Link>}
                  </div>
                </form>
              )}
              {shown.length ? (
                <InView threshold={0.05}>
                  <p role="status" className="mb-6 text-muted">{shown.length} {shown.length === 1 ? "program" : "programs"}{hasFilters(f) ? " match" : ""}.</p>
                  <div className="reveal grid gap-6 md:grid-cols-2">{shown.map((p) => <ProgramCard key={p.slug} program={p} />)}</div>
                </InView>
              ) : all.length ? (
                <div className="max-w-2xl border-t-2 border-ink pt-6">
                  <h3 className="display text-3xl sm:text-4xl">{PROGRAMS_PAGE.noMatch.title}</h3>
                  <p className="mt-3 text-lg text-muted">{PROGRAMS_PAGE.noMatch.body}</p>
                  <div className="mt-6"><ButtonLink href="/programs" variant="secondary">Clear filters</ButtonLink></div>
                </div>
              ) : (
                <div className="max-w-2xl border-t-2 border-ink pt-6">
                  <h3 className="display text-3xl sm:text-4xl">{PROGRAMS_PAGE.empty.title}</h3>
                  <p className="mt-3 text-lg text-muted">{PROGRAMS_PAGE.empty.body}</p>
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
              <SectionHeader id="why" title={PROGRAMS_PAGE.why.title} />
              <InView threshold={0.1}>
                <ul className="grid gap-x-12 sm:grid-cols-2">
                  {HOME.why.items.map((it, i) => (
                    <li key={it.name} className="reveal border-t-2 border-ink py-7" style={{ ["--d" as string]: `${Math.min(i, 6) * 0.08}s` }}>
                      <h3 className="display text-2xl sm:text-3xl">{it.name}</h3>
                      <p className="mt-2 max-w-xl text-lg leading-relaxed text-muted">{it.body}</p>
                    </li>
                  ))}
                </ul>
              </InView>
            </Section>
          ),
        },
        {
          key: "faq",
          render: (theme) => (
            <Section key="faq" theme={theme} labelledBy="faq">
              <SectionHeader id="faq" title={HOME.faq.title} />
              <div className="max-w-3xl"><FAQAccordion items={faqItems} /></div>
            </Section>
          ),
        },
        {
          key: "cta",
          render: (theme) => (
            <Section key="cta" theme={theme} labelledBy="cta">
              <div className="mx-auto max-w-4xl text-center">
                <h2 id="cta" className="display text-5xl sm:text-7xl lg:text-8xl">{PROGRAMS_PAGE.cta.title}</h2>
                <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{PROGRAMS_PAGE.cta.lead}</p>
                <div className="mt-9 flex flex-wrap justify-center gap-3">
                  <ButtonLink href="/apply" event="click_apply_now" eventProps={{ cta_id: "programs_closing" }}>Apply now</ButtonLink>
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
