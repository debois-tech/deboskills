import Image from "next/image";
import Link from "next/link";
import { DEFAULT_FAQS, HOME, HOME_DEFAULTS } from "@/content/pages";
import { mediaUrl } from "@/lib/admin/media";
import { getProgramOptions } from "@/lib/data/public";
import type { HomeBundle } from "@/lib/data/homepage";
import { eventHasEnded, type Program, type ProgramOption } from "@/lib/data/types";
import { FALLBACK_LIMIT, pickItems, type HomeSection } from "@/lib/home-sections";
import { eventItem, programItem } from "@/lib/student/items";
import { noticeKind, NOTICE_LABEL } from "@/lib/student/notices";
import { Cover, EmptyTile, TileGrid, raisedClass, tileClass } from "./bento/Tiles";
import { FAQAccordion } from "./FAQAccordion";
import { InView } from "./InView";
import { GuestOnly } from "./bento/Actions";
import { LeadForm } from "./LeadForm";
import { rhythm, type RhythmItem } from "./rhythm";
import { StepRail } from "./StepRail";
import { ButtonLink, Section, SectionHeader } from "./ui";

/** Which analytics event a button counts as, from where it points. */
const ctaEvent = (href: string) => (href.startsWith("/apply") ? "click_apply_now" as const : href.startsWith("/contact") ? "click_enquire_now" as const : undefined);

const link = "after:absolute after:inset-0 after:rounded-[var(--radius-lg)]";
const lift = "relative transition-[transform,border-color] duration-300 hover:-translate-y-0.5";

/** The top of the homepage: one headline, two actions and four tiles leading to the four things the site holds. */
function BentoHero({ section, bundle }: { section?: HomeSection; bundle: HomeBundle }) {
  const d = HOME_DEFAULTS.hero;
  const { title = d.title, lead = d.lead, primary = d.primary, secondary = d.secondary } = section?.content ?? {};
  const featured: Program | undefined = bundle.programs.find((p) => p.isFeatured) ?? bundle.programs[0];
  const ahead = bundle.events.filter((e) => e.phase !== "completed" && !eventHasEnded(e));
  const event = ahead.find((e) => noticeKind(e.startsAt, e.endsAt) === "live") ?? ahead[0];
  const kind = event ? noticeKind(event.startsAt, event.endsAt) : null;
  const banner = mediaUrl(section?.imagePath ?? "");
  const cover = featured?.imagePath || featured?.bannerPath || "";
  const pictured = Boolean(banner || cover);
  const count = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : "");
  return (
    <div className="hero relative isolate overflow-hidden bg-paper text-ink on-dark">
      <div aria-hidden className="hero-horizon" />
      <div className="container-x pb-10 pt-8 sm:pb-16 sm:pt-12">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="hero-in display text-hero" style={{ ["--d" as string]: ".05s" }}>{title}</h1>
          <p className="hero-in mx-auto mt-4 max-w-2xl text-lead text-muted" style={{ ["--d" as string]: ".12s" }}>{lead}</p>
          <div className="hero-in mt-6 flex flex-wrap justify-center gap-3" style={{ ["--d" as string]: ".18s" }}>
            <ButtonLink href={primary.href} event={ctaEvent(primary.href)} eventProps={{ cta_id: "hero" }}>{primary.label}</ButtonLink>
            {(() => {
              const button = <ButtonLink href={secondary.href} variant="secondary" event={ctaEvent(secondary.href)} eventProps={{ cta_id: "hero" }}>{secondary.label}</ButtonLink>;
              return secondary.href.startsWith("/signup") ? <GuestOnly>{button}</GuestOnly> : button;
            })()}
          </div>
        </div>
        <ul className="hero-in mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]" style={{ ["--d" as string]: ".24s" }}>
          <li className={`${lift} flex ${pictured ? "min-h-72" : "min-h-52"} flex-col rounded-[var(--radius-lg)] bg-glow p-3 text-forest sm:col-span-2 lg:col-span-1 lg:row-span-2`}>
            {banner
              ? <div aria-hidden className="relative min-h-44 flex-1 overflow-hidden rounded-[var(--radius)]"><Image src={banner} alt="" fill priority sizes="(min-width:1024px) 580px, 92vw" className="object-cover" /></div>
              : cover && <Cover path={cover} priority className="min-h-44 flex-1 rounded-[var(--radius)]" />}
            <div className={pictured ? "p-3 pt-5" : "flex flex-1 flex-col-reverse justify-between gap-8 p-3 sm:p-5"}>
              <h2 className={`display ${pictured ? "text-h2" : "text-h1"}`}><Link href="/programs" className={link}>Programs</Link></h2>
              <p className={pictured ? "mt-2 text-ui font-semibold" : "max-w-sm text-h4 font-semibold sm:text-h3"}>{featured ? featured.title : "Online courses and in-person batches."}</p>
            </div>
          </li>
          <li className={`${lift} light-surface flex min-h-40 flex-col justify-between gap-6 rounded-[var(--radius-lg)] p-5 sm:col-span-2 sm:p-6`}>
            <p className="text-sm font-semibold text-brand-text">{kind ? NOTICE_LABEL[kind] : "Free webinars and events"}</p>
            <div>
              <h2 className="display text-h3"><Link href="/events" className={link}>Events</Link></h2>
              <p className="mt-2 text-ui text-muted">{event ? event.title : "Sessions appear here as soon as they are scheduled."}</p>
            </div>
          </li>
          <li className={`${tileClass} ${lift} flex min-h-40 flex-col justify-end p-5 sm:p-6`}>
            <h2 className="display text-h4"><Link href="/certifications" className={link}>Certifications</Link></h2>
            <p className="mt-2 text-sm text-muted">{count(bundle.certifications.length, "certification", "certifications") || "Recognised credentials to work toward."}</p>
          </li>
          <li className={`${tileClass} ${lift} flex min-h-40 flex-col justify-end p-5 sm:p-6`}>
            <h2 className="display text-h4"><Link href="/mentors" className={link}>Mentors</Link></h2>
            <p className="mt-2 text-sm text-muted">{count(bundle.mentors.length, "mentor", "mentors") || "The people who teach the programs."}</p>
          </li>
        </ul>
      </div>
    </div>
  );
}

function build(s: HomeSection, b: HomeBundle, programOptions: ProgramOption[]): RhythmItem | null {
  const c = s.content, id = `home-${s.key}`;
  switch (s.key) {
    case "programs": {
      const items = pickItems(b.programs, c.ids, 3);
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          <SectionHeader id={id} title={c.title} lead={c.lead || undefined} />
          {items.length ? (
            <InView threshold={0.1}>
              <div className="reveal">
                <TileGrid items={items.map(programItem)} />
                {b.programs.length > items.length && <div className="mt-8"><ButtonLink href="/programs" variant="secondary">See all programs</ButtonLink></div>}
              </div>
            </InView>
          ) : (
            <EmptyTile as="h3" title={HOME.programs.empty.title} body={HOME.programs.empty.body}><ButtonLink href="/apply">Share your details</ButtonLink></EmptyTile>
          )}
        </Section>
      ) };
    }
    case "events": {
      // Shown only when the admin picked events for the homepage; the bento tile above already leads to the next one.
      if (!c.ids.length) return null;
      const items = pickItems(b.events, c.ids, FALLBACK_LIMIT.events);
      if (!items.length) return null;
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          <SectionHeader id={id} title={c.title} lead={c.lead || undefined} />
          <TileGrid items={items.map(eventItem)} />
        </Section>
      ) };
    }
    case "trust":
      if (!c.metrics.length) return null;
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          <SectionHeader id={id} title={c.title} />
          <InView threshold={0.1}>
            <dl className="reveal grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {c.metrics.map((m) => (
                <div key={m.label} className={`${tileClass} p-5 sm:p-6`}>
                  <dt className="text-sm font-semibold text-muted">{m.label}</dt>
                  <dd className="mt-2"><span className="display block text-h1">{m.value}</span>{m.description && <span className="mt-2 block text-ui text-muted">{m.description}</span>}</dd>
                </div>
              ))}
            </dl>
          </InView>
        </Section>
      ) };
    case "about": {
      const img = mediaUrl(s.imagePath);
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          {img ? (
            <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
              <div className={`${tileClass} p-6 sm:p-10`}>
                <SectionHeader id={id} title={c.title} />
                <div className="max-w-2xl space-y-4 text-prose">{c.body.map((p, i) => <p key={i}>{p}</p>)}</div>
                {c.primary.href && <div className="mt-8"><ButtonLink href={c.primary.href} variant="secondary">{c.primary.label}</ButtonLink></div>}
              </div>
              <div className="relative min-h-64 overflow-hidden rounded-[var(--radius-lg)]"><Image src={img} alt="" fill sizes="(min-width:1024px) 480px, 92vw" className="object-cover" /></div>
            </div>
          ) : (
            // No picture: the title sits beside the text, so the section uses the full width instead of one narrow card.
            <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
              <SectionHeader id={id} title={c.title} className="mb-0" />
              <div>
                <div className="max-w-2xl space-y-4 text-prose">{c.body.map((p, i) => <p key={i}>{p}</p>)}</div>
                {c.primary.href && <div className="mt-8"><ButtonLink href={c.primary.href} variant="secondary">{c.primary.label}</ButtonLink></div>}
              </div>
            </div>
          )}
        </Section>
      ) };
    }
    case "why":
      if (!c.steps.length) return null;
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          <SectionHeader id={id} title={c.title} />
          <StepRail steps={c.steps} />
        </Section>
      ) };
    case "faqs": {
      // Site-wide FAQs from the admin; until the team publishes some, the typed starter questions stand in.
      const pool = b.faqs.length ? pickItems(b.faqs, c.ids, FALLBACK_LIMIT.faqs) : DEFAULT_FAQS.slice(0, FALLBACK_LIMIT.faqs);
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          <SectionHeader id={id} title={c.title} />
          <div className="max-w-3xl"><FAQAccordion items={pool.map((f) => ({ question: f.question, answer: f.answer }))} /></div>
        </Section>
      ) };
    }
    case "cta":
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          <div className="grid items-start gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="flex flex-col gap-8 rounded-[var(--radius-lg)] bg-glow p-6 text-forest sm:p-10 lg:sticky lg:top-[calc(var(--header-bottom)+0.75rem)]">
              <div>
                <h2 id={id} className="display text-h1">{c.title}</h2>
                {c.lead && <p className="mt-4 max-w-md text-lead font-semibold">{c.lead}</p>}
              </div>
              <GuestOnly><p className="text-ui font-semibold">Ready already? <Link href="/signup" className="underline underline-offset-4">Create a free account</Link>.</p></GuestOnly>
            </div>
            <div className={`${raisedClass} p-5 sm:p-8`}>
              <h3 className="display mb-5 text-h3">Talk to us</h3>
              <LeadForm programs={programOptions} />
            </div>
          </div>
        </Section>
      ) };
    // Certifications and mentors are the tiles at the top; internships, projects and stories are no longer part of the site's UI.
    default:
      return null;
  }
}

/**
 * The whole homepage from resolved sections: the bento hero, then every enabled section that has something to show, through rhythm() so the tones
 * alternate and the last one is white. Used by the real home page and by the admin preview, so what you preview is what visitors get.
 */
export async function HomeView({ sections, bundle }: { sections: HomeSection[]; bundle: HomeBundle }) {
  const options = await getProgramOptions();
  const hero = sections.find((s) => s.key === "hero");
  const items = sections.filter((s) => s.key !== "hero" && s.isEnabled).map((s) => build(s, bundle, options)).filter((x): x is RhythmItem => x !== null);
  return (
    <>
      <BentoHero section={hero} bundle={bundle} />
      {rhythm(items)}
    </>
  );
}
