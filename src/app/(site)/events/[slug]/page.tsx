import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { EventRegisterForm } from "@/components/EventRegisterForm";
import { FAQAccordion } from "@/components/FAQAccordion";
import { rhythm, type RhythmItem } from "@/components/rhythm";
import { StickySubnav } from "@/components/StickySubnav";
import { Breadcrumb, PageHero, Section, SectionHeader } from "@/components/ui";
import { EVENTS_PAGE } from "@/content/pages";
import { SITE } from "@/content/site";
import { mediaUrl } from "@/lib/admin/media";
import { getPublishedEvent } from "@/lib/data/public";
import { EVENT_PHASE_LABEL, EVENT_TYPE_LABEL, MODE_LABEL, eventAcceptsRegistration, eventHasEnded } from "@/lib/data/types";
import { formatDate, formatDateTime, paragraphs } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

// Generated on first visit, then cached (events come from the database).
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const e = await getPublishedEvent((await params).slug);
  if (!e) return {};
  return pageMeta(e.seoTitle || e.title, e.seoDescription || e.summary || SITE.description, `/events/${e.slug}`);
}

export default async function EventPage({ params }: Params) {
  const e = await getPublishedEvent((await params).slug);
  if (!e) notFound();

  // Seats are counted by the database when someone registers, so a full event says so at that moment.
  const open = eventAcceptsRegistration(e);
  const description = paragraphs(e.description);
  const faqs = e.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer }));
  const banner = mediaUrl(e.bannerPath);
  const state = eventHasEnded(e) ? EVENT_PHASE_LABEL.completed : e.phase === "registration_open" && !open ? EVENT_PHASE_LABEL.registration_closed : EVENT_PHASE_LABEL[e.phase];
  const facts = ([
    ["Type", EVENT_TYPE_LABEL[e.type]], ["Starts", e.startsAt ? formatDateTime(e.startsAt) : "Date to be announced"], ["Ends", e.endsAt ? formatDateTime(e.endsAt) : ""],
    ["Mode", e.mode ? MODE_LABEL[e.mode] : ""], ["Where", e.venue], ["Register by", e.registrationDeadline ? formatDate(e.registrationDeadline) : ""],
    ["Seats", e.capacity != null ? `${e.capacity} in total` : ""], ["Status", state],
  ] as const).filter(([, v]) => v);

  const items: (RhythmItem & { label: string })[] = [];
  if (description.length || e.agenda.length) items.push({
    key: "about", label: "About",
    render: (theme) => (
      <Section key="about" id="about" theme={theme} labelledBy="about-title">
        <SectionHeader id="about-title" title="About this event." lead={EVENTS_PAGE.timeNote} />
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{description.map((t, n) => <p key={n}>{t}</p>)}</div>
          {e.agenda.length > 0 && (
            <div><h3 className="text-sm font-semibold text-muted">Agenda</h3>
              <ol className="mt-3 space-y-2">{e.agenda.map((a, n) => <li key={n} className="flex gap-4 text-lg leading-snug"><span className="font-mono text-sm font-semibold text-brand-text">{String(n + 1).padStart(2, "0")}</span>{a}</li>)}</ol></div>
          )}
        </div>
      </Section>
    ),
  });
  if (e.speakers.length) items.push({
    key: "speakers", label: "Speakers",
    render: (theme) => (
      <Section key="speakers" id="speakers" theme={theme} labelledBy="speakers-title">
        <SectionHeader id="speakers-title" title="Speakers." />
        <ul className="grid gap-6 md:grid-cols-2">
          {e.speakers.map((s, i) => (
            <li key={`${s.name}-${i}`} className="border-t-2 border-ink pt-4">
              <h3 className="display text-2xl sm:text-3xl">{s.name}</h3>
              {s.designation && <p className="mt-1 font-semibold text-muted">{s.designation}</p>}
              {s.bio && <p className="mt-3 whitespace-pre-line text-[17px] leading-relaxed">{s.bio}</p>}
            </li>
          ))}
        </ul>
      </Section>
    ),
  });
  if (e.resources.length) items.push({
    key: "resources", label: "Resources",
    render: (theme) => (
      <Section key="resources" id="resources" theme={theme} labelledBy="resources-title">
        <SectionHeader id="resources-title" title="Recordings and resources." />
        <ul className="max-w-2xl divide-y divide-line border-y border-line">
          {e.resources.map((r, n) => <li key={n}><a href={r.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center py-3 text-lg font-semibold underline-offset-4 hover:underline">{r.title}<span className="sr-only"> (opens in a new tab)</span></a></li>)}
        </ul>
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
    key: "register", label: "Register",
    render: (theme) => (
      <Section key="register" id="register" theme={theme} labelledBy="register-title">
        <SectionHeader id="register-title" title={open ? "Register." : "Registration."} lead={open ? `Register for ${e.title}.` : EVENTS_PAGE.closedNote} />
        {open && <div className="max-w-3xl"><EventRegisterForm event={{ slug: e.slug, title: e.title }} /></div>}
      </Section>
    ),
  });

  return (
    <>
      <StickySubnav items={items.map((x) => ({ id: x.key, label: x.label }))} applyHref="#register" />
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Events", href: "/events" }, { label: e.title }]} />
      <PageHero title={e.title} lead={e.summary || undefined}
        footer={<>
          {banner && <Image src={banner} alt="" width={1200} height={400} priority className="mb-10 aspect-[3/1] w-full rounded-[var(--radius)] object-cover" />}
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3 lg:grid-cols-4">
            {facts.map(([k, v]) => <div key={k}><dt className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{k}</dt><dd className="mt-1 text-lg font-semibold">{v}</dd></div>)}
          </dl>
        </>} />
      {rhythm(items)}
    </>
  );
}
