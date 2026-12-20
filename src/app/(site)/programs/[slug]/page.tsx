import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyBar } from "@/components/bento/Actions";
import { Cover, chipClass, tileClass } from "@/components/bento/Tiles";
import { FAQAccordion } from "@/components/FAQAccordion";
import { MentorCard } from "@/components/PeopleCards";
import { BatchList, CurriculumAccordion, ProgramSnapshot } from "@/components/ProgramParts";
import { PixelEdge } from "@/components/PixelEdge";
import { TrackOnMount } from "@/components/TrackOnMount";
import { Badge, Breadcrumb, Tag } from "@/components/ui";
import { CERT_ISSUER_NOTE } from "@/content/pages";
import { SITE } from "@/content/site";
import { mediaUrl } from "@/lib/admin/media";
import { getPreviewLessons, getProgramPeople, getPublishedProgram } from "@/lib/data/public";
import { CERT_RELATIONSHIP_LABEL, MODE_LABEL, batchIsOpen, todayIst } from "@/lib/data/types";
import { formatDate, paragraphs, priceOf } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { programPrice } from "@/lib/student/items";
import { youtubeEmbed } from "@/lib/student/youtube";
import Link from "next/link";
import type { ReactNode } from "react";

type Params = { params: Promise<{ slug: string }> };

// No pages are prerendered at build (programs come from the database), but with this each program page is generated on first visit and then cached.
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getPublishedProgram((await params).slug);
  if (!p) return {};
  return { ...pageMeta(p.seoTitle || p.title, p.seoDescription || p.summary || SITE.description, `/programs/${p.slug}`), ...(p.socialImagePath ? { openGraph: { images: [mediaUrl(p.socialImagePath)] } } : {}) };
}

function Card({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`${tileClass} p-6 sm:p-8 ${wide ? "lg:col-span-2" : ""}`}>
      <h2 className="display mb-5 text-2xl sm:text-3xl">{title}</h2>
      {children}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">{items.map((o) => <li key={o} className="flex gap-4 text-[17px] leading-snug"><span aria-hidden className="mt-2 size-2.5 shrink-0 bg-brand-logo" />{o}</li>)}</ul>
);

export default async function ProgramPage({ params }: Params) {
  const { slug } = await params;
  const [p, { mentors }] = await Promise.all([getPublishedProgram(slug), getProgramPeople(slug)]);
  if (!p) notFound();
  // A video preview needs a playable link; a booklet preview is just its title (the text is for enrolled students).
  const previews = (await getPreviewLessons(p.id)).flatMap((l): (typeof l & { src: string | null })[] => { if (l.type === "booklet") return [{ ...l, src: null }]; const src = youtubeEmbed(l.video_url); return src ? [{ ...l, src }] : []; });

  const applyHref = `/apply?program=${encodeURIComponent(p.slug)}`;
  const overview = paragraphs(p.overview);
  const facts = ([["Who should join", p.targetAudience], ["Prerequisites", p.prerequisites], ["Eligibility", p.eligibility]] as const).filter(([, v]) => v);
  const faqs = p.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer }));
  const price = p.isPaid && !p.talkToUs ? priceOf(p) : null;
  const included = ([["Included", p.feeInclusions], ["Instalments", p.installmentText], ["How to pay", p.paymentInstructions], ["Venue", p.venue], ["Register by", p.registrationDeadline ? formatDate(p.registrationDeadline) : ""]] as const).filter(([, v]) => v);

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Course", name: p.title, description: p.summary || p.overview.slice(0, 200),
    provider: { "@type": "Organization", name: SITE.parent.legalName, url: SITE.parent.url },
  };

  return (
    <>
      <TrackOnMount event="view_program" programSlug={p.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Programs", href: "/programs" }, { label: p.title }]} />
      <div className="hero bg-paper text-ink on-dark">
        <div className="container-x pb-12 pt-6 sm:pb-20">
          <Cover path={p.bannerPath || p.imagePath} priority sizes="(min-width:1280px) 1200px, 96vw" className="h-48 rounded-[var(--radius-lg)] sm:h-[340px]" />
          <div className="mx-auto mt-8 max-w-3xl text-center">
            <ul className="flex flex-wrap justify-center gap-2">
              {[p.mode && MODE_LABEL[p.mode], p.category].filter(Boolean).map((c) => <li key={c as string} className={chipClass}>{c}</li>)}
              {p.isSample && <li><Badge>Sample</Badge></li>}
            </ul>
            <h1 className="display mt-5 text-4xl sm:text-6xl">{p.title}</h1>
            {p.summary && <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{p.summary}</p>}
          </div>
          <div className="mt-10"><ProgramSnapshot program={p} /></div>
        </div>
      </div>
      <PixelEdge from="var(--paper)" to="#ffffff" />
      <section className="light-surface pb-40 pt-14 sm:pb-32 sm:pt-20" aria-label="Program details">
        <div className="container-x grid items-start gap-4 lg:grid-cols-2">
          {overview.length > 0 && <Card title="Overview" wide><div className="max-w-3xl space-y-4 text-[17px] leading-relaxed">{overview.map((t, i) => <p key={i}>{t}</p>)}</div></Card>}
          {previews.length > 0 && (
            <Card title={previews.every((l) => l.type === "booklet") ? (previews.length === 1 ? "A free lesson" : "Free lessons") : previews.length === 1 ? "Watch a free lesson" : "Watch free lessons"} wide>
              <ul className={`grid gap-6 ${previews.length === 1 ? "max-w-3xl" : "md:grid-cols-2"}`}>
                {previews.map((l) => (
                  <li key={l.id}>
                    {l.src
                      ? <><div className="relative aspect-video w-full max-w-full overflow-hidden rounded-[var(--radius)] border border-line bg-paper"><iframe src={l.src} loading="lazy" title={l.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" /></div>
                          <h3 className="mt-3 font-semibold">{l.title}</h3></>
                      : <div className="flex items-center gap-4 rounded-[var(--radius)] bg-paper px-4 py-3">
                          <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-brand-text"><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></svg>
                          <h3 className="font-semibold">{l.title}<span className="block text-sm font-normal text-muted">Reading lesson (a booklet)</span></h3>
                        </div>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {(p.outcomes.length > 0 || p.tools.length > 0) && (
            <Card title={p.outcomes.length ? "What you will learn" : "Tools and technologies"}>
              {p.outcomes.length > 0 && <Bullets items={p.outcomes} />}
              {p.tools.length > 0 && <ul aria-label="Tools and technologies" className={`flex flex-wrap gap-2 ${p.outcomes.length ? "mt-6" : ""}`}>{p.tools.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>}
            </Card>
          )}
          {(p.modules.length > 0 || p.lessonTitles.length > 0) && (
            <Card title="Curriculum">
              {p.modules.length > 0 && <CurriculumAccordion modules={p.modules} />}
              {p.lessonTitles.length > 0 && (
                <>
                  <h3 className={`text-sm font-semibold text-muted ${p.modules.length ? "mt-6" : ""}`}>{p.lessonTitles.length} {p.lessonTitles.length === 1 ? "lesson" : "lessons"}</h3>
                  <ol className="mt-3 space-y-2">{p.lessonTitles.map((t, i) => <li key={`${i}-${t}`} className="flex gap-4 rounded-[var(--radius)] bg-paper px-4 py-3"><span className="font-mono text-sm font-semibold text-brand-text">{String(i + 1).padStart(2, "0")}</span>{t}</li>)}</ol>
                </>
              )}
            </Card>
          )}
          {p.projects.length > 0 && <Card title="What you will build"><Bullets items={p.projects} /></Card>}
          {facts.length > 0 && (
            <Card title="Before you join">
              <dl className="space-y-4">{facts.map(([k, v]) => <div key={k}><dt className="text-sm font-semibold text-muted">{k}</dt><dd className="mt-1 whitespace-pre-line">{v}</dd></div>)}</dl>
            </Card>
          )}
          {(included.length > 0 || price) && (
            <Card title={p.isPaid && !p.talkToUs ? "Fee and what is included" : "What is included"}>
              {price && <p className="display mb-4 text-4xl">{price.pay}{price.list && <span className="ml-3 text-xl text-muted line-through"><span className="sr-only">Was </span>{price.list}</span>}</p>}
              <dl className="space-y-4">{included.map(([k, v]) => <div key={k}><dt className="text-sm font-semibold text-muted">{k}</dt><dd className="mt-1 whitespace-pre-line">{v}</dd></div>)}</dl>
            </Card>
          )}
          {p.batches.length > 0 && <Card title="Batches" wide><BatchList batches={p.batches} hideFee={p.talkToUs} applyHref={`/signup?next=${encodeURIComponent(`/programs/${p.slug}`)}`} /></Card>}
          {p.methodology && <Card title="How it is taught" wide><div className="max-w-3xl space-y-4 text-[17px] leading-relaxed">{paragraphs(p.methodology).map((t, i) => <p key={i}>{t}</p>)}</div></Card>}
          {p.certifications.length > 0 && (
            <Card title="Certifications and credentials" wide>
              <p className="mb-4 text-muted">{CERT_ISSUER_NOTE}</p>
              <ul className="grid gap-3 sm:grid-cols-2">
                {p.certifications.map((c) => (
                  <li key={c.slug} className="rounded-[var(--radius)] border border-line bg-paper p-4">
                    <p className="text-xs font-semibold text-brand-text">{CERT_RELATIONSHIP_LABEL[c.relationship]}</p>
                    <Link href={`/certifications/${c.slug}`} className="mt-1 block text-lg font-semibold underline-offset-4 hover:underline">{c.name}</Link>
                    <p className="mt-1 text-sm text-muted">{c.providerName ? `Issued by ${c.providerName}.` : "Issued by its provider."}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {mentors.length > 0 && (
            <Card title={mentors.length === 1 ? "Your mentor" : "Your mentors"} wide>
              <ul className="grid items-stretch gap-4 md:grid-cols-2">{mentors.map((m) => <li key={m.id} className="flex flex-col [&>*]:flex-1"><MentorCard mentor={m} /></li>)}</ul>
            </Card>
          )}
          {faqs.length > 0 && <Card title="Questions" wide><FAQAccordion items={faqs} /></Card>}
        </div>
      </section>
      <BuyBar id={p.id} slug={p.slug} price={programPrice(p)} listPrice={price?.list || undefined} paid={p.isPaid} open={!(p.registrationDeadline && p.registrationDeadline < todayIst()) && (!p.batches.length || p.batches.some((b) => batchIsOpen(b)))} talkHref={applyHref} talkOnly={p.talkToUs} />
    </>
  );
}
