import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FAQAccordion } from "@/components/FAQAccordion";
import { InternshipApplyForm } from "@/components/InternshipApplyForm";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { StickySubnav } from "@/components/StickySubnav";
import { Breadcrumb, PageHero, Section, SectionHeader, Tag } from "@/components/ui";
import { INTERNSHIPS_PAGE } from "@/content/pages";
import { SITE } from "@/content/site";
import { getPublishedInternship } from "@/lib/data/public";
import { INTERNSHIP_PHASE_LABEL, MODE_LABEL, internshipIsOpen } from "@/lib/data/types";
import { formatDate, paragraphs } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

// Generated on first visit, then cached (internships come from the database).
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const i = await getPublishedInternship((await params).slug);
  if (!i) return {};
  return pageMeta(i.seoTitle || `${i.title} internship`, i.seoDescription || i.summary || SITE.description, `/internships/${i.slug}`);
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="grid max-w-4xl gap-x-12 gap-y-4 sm:grid-cols-2">{items.map((o) => <li key={o} className="flex gap-4 text-lg leading-snug"><span aria-hidden className="mt-2 size-2.5 shrink-0 bg-brand-logo" />{o}</li>)}</ul>
);

export default async function InternshipPage({ params }: Params) {
  const i = await getPublishedInternship((await params).slug);
  if (!i) notFound();

  const open = internshipIsOpen(i);
  const description = paragraphs(i.description);
  const faqs = i.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer }));
  const facts = ([["Domain", i.domain], ["Duration", i.duration], ["Mode", i.mode ? MODE_LABEL[i.mode] : ""], ["Apply by", i.applicationDeadline ? formatDate(i.applicationDeadline) : ""], ["Status", open ? INTERNSHIP_PHASE_LABEL.open : i.phase === "open" ? INTERNSHIP_PHASE_LABEL.closed : INTERNSHIP_PHASE_LABEL[i.phase]]] as const).filter(([, v]) => v);

  const items: (RhythmItem & { label: string })[] = [];
  if (description.length || i.eligibility) items.push({
    key: "overview", label: "Overview",
    render: (theme) => (
      <Section key="overview" id="overview" theme={theme} labelledBy="overview-title">
        <SectionHeader id="overview-title" title="Overview." />
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{description.map((t, n) => <p key={n}>{t}</p>)}</div>
          {i.eligibility && <div className="border-t-2 border-ink pt-4"><h3 className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">Eligibility</h3><p className="mt-2 whitespace-pre-line text-[17px]">{i.eligibility}</p></div>}
        </div>
      </Section>
    ),
  });
  if (i.responsibilities.length || i.projects.length) items.push({
    key: "work", label: "What you will work on",
    render: (theme) => (
      <Section key="work" id="work" theme={theme} labelledBy="work-title">
        <SectionHeader id="work-title" title="What you will work on." />
        {i.responsibilities.length > 0 && <Bullets items={i.responsibilities} />}
        {i.projects.length > 0 && <div className="mt-12"><h3 className="text-sm font-semibold text-muted">Projects and tasks</h3><div className="mt-3"><Bullets items={i.projects} /></div></div>}
      </Section>
    ),
  });
  if (i.skills.length || i.outcomes.length) items.push({
    key: "skills", label: "Skills and outcomes",
    render: (theme) => (
      <Section key="skills" id="skills" theme={theme} labelledBy="skills-title">
        <SectionHeader id="skills-title" title="Skills and outcomes." />
        {i.skills.length > 0 && <div><h3 className="text-sm font-semibold text-muted">Skills required</h3><ul className="mt-3 flex flex-wrap gap-2">{i.skills.map((s) => <li key={s}><Tag>{s}</Tag></li>)}</ul></div>}
        {i.outcomes.length > 0 && <div className="mt-12"><h3 className="text-sm font-semibold text-muted">What you will learn</h3><div className="mt-3"><Bullets items={i.outcomes} /></div></div>}
      </Section>
    ),
  });
  if (i.structure || i.applicationProcess) items.push({
    key: "process", label: "Structure and process",
    render: (theme) => (
      <Section key="process" id="process" theme={theme} labelledBy="process-title">
        <SectionHeader id="process-title" title="Structure and process." />
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          {i.structure && <div><h3 className="text-sm font-semibold text-muted">Internship structure</h3><div className="mt-3 space-y-4 text-lg leading-relaxed">{paragraphs(i.structure).map((t, n) => <p key={n}>{t}</p>)}</div></div>}
          {i.applicationProcess && <div><h3 className="text-sm font-semibold text-muted">How applying works</h3><div className="mt-3 space-y-4 text-lg leading-relaxed">{paragraphs(i.applicationProcess).map((t, n) => <p key={n}>{t}</p>)}</div></div>}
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
    key: "apply", label: "Apply",
    render: (theme) => (
      <Section key="apply" id="apply" theme={theme} labelledBy="apply-title">
        <SectionHeader id="apply-title" title={open ? "Apply." : "Applications."} lead={open ? `Apply for ${i.title}.` : INTERNSHIPS_PAGE.closedNote} />
        {open && <div className="max-w-3xl"><InternshipApplyForm internship={{ slug: i.slug, title: i.title }} /></div>}
      </Section>
    ),
  });

  return (
    <>
      <StickySubnav items={items.map((x) => ({ id: x.key, label: x.label }))} applyHref="#apply" />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Internships", href: "/internships" }, { label: i.title }]} />
      <PageHero title={i.title} lead={i.summary || undefined}
        footer={facts.length > 0 ? (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3 lg:grid-cols-5">
            {facts.map(([k, v]) => <div key={k}><dt className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{k}</dt><dd className="mt-1 text-lg font-semibold">{v}</dd></div>)}
          </dl>
        ) : undefined} />
      {rhythm(items)}
    </>
  );
}
