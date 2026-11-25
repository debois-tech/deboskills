import Image from "next/image";
import type { ReactNode } from "react";
import { DEFAULT_FAQS, HOME } from "@/content/pages";
import { mediaUrl } from "@/lib/admin/media";
import type { HomeBundle } from "@/lib/data/homepage";
import { eventHasEnded } from "@/lib/data/types";
import { FALLBACK_LIMIT, pickItems, type HomeSection, type PickerKey } from "@/lib/home-sections";
import { CertificationCard } from "./CertificationCard";
import { EventCard } from "./EventCard";
import { FAQAccordion } from "./FAQAccordion";
import { Hero, ctaEvent } from "./Hero";
import { InView } from "./InView";
import { InternshipCard } from "./InternshipCard";
import { MentorCard, ProjectCard, StoryCard } from "./PeopleCards";
import { ProgramCard } from "./ProgramCard";
import { rhythm, type RhythmItem } from "./rhythm";
import { StepRail } from "./StepRail";
import { ButtonLink, Section, SectionHeader } from "./ui";

const SEE_ALL: Record<Exclude<PickerKey, "faqs">, { href: string; label: string }> = {
  programs: { href: "/programs", label: "See all programs" }, certifications: { href: "/certifications", label: "See all certifications" },
  internships: { href: "/internships", label: "See all internships" }, projects: { href: "/projects", label: "See all projects" },
  stories: { href: "/stories", label: "Read more stories" }, mentors: { href: "/mentors", label: "Meet all mentors" }, events: { href: "/events", label: "See all events" },
};

/** A heading, a grid of cards and an optional "see all" button. Not built at all when there is nothing to show (no placeholders). */
function cardsSection(s: HomeSection, nodes: ReactNode[], total: number, seeAll?: { href: string; label: string }): RhythmItem | null {
  if (!nodes.length) return null;
  const id = `home-${s.key}`;
  return {
    key: s.key,
    render: (theme) => (
      <Section key={s.key} theme={theme} labelledBy={id}>
        <SectionHeader id={id} title={s.content.title} lead={s.content.lead || undefined} />
        <InView threshold={0.1}>
          <ul className="reveal grid items-stretch gap-6 md:grid-cols-2">{nodes.map((n, i) => <li key={i} className="flex flex-col [&>*]:flex-1">{n}</li>)}</ul>
          {seeAll && total > nodes.length && <div className="mt-10"><ButtonLink href={seeAll.href} variant="secondary">{seeAll.label}</ButtonLink></div>}
        </InView>
      </Section>
    ),
  };
}

function build(s: HomeSection, b: HomeBundle): RhythmItem | null {
  const c = s.content, id = `home-${s.key}`, limit = (k: PickerKey) => FALLBACK_LIMIT[k];
  switch (s.key) {
    case "trust":
      if (!c.metrics.length) return null;
      return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy={id}>
          <SectionHeader id={id} title={c.title} />
          <InView threshold={0.1}>
            <dl className="reveal grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {c.metrics.map((m) => (
                <div key={m.label} className="border-t-2 border-ink pt-4">
                  <dt className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{m.label}</dt>
                  <dd className="mt-2"><span className="display block text-5xl sm:text-6xl">{m.value}</span>{m.description && <span className="mt-2 block text-[15px] leading-relaxed text-muted">{m.description}</span>}</dd>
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
          <div className={`grid gap-10 ${img ? "lg:grid-cols-[1.1fr_0.9fr] lg:gap-16" : ""}`}>
            <div>
              <SectionHeader id={id} title={c.title} />
              <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{c.body.map((p, i) => <p key={i}>{p}</p>)}</div>
              {c.primary.href && <div className="mt-8"><ButtonLink href={c.primary.href} variant="secondary">{c.primary.label}</ButtonLink></div>}
            </div>
            {img && <Image src={img} alt="" width={900} height={675} sizes="(min-width:1024px) 480px, 92vw" className="aspect-[4/3] w-full rounded-[var(--radius)] object-cover" />}
          </div>
        </Section>
      ) };
    }
    case "programs": {
      if (!b.programs.length) return { key: s.key, render: (theme) => (
        <Section key={s.key} theme={theme} labelledBy="home-programs">
          <SectionHeader id="home-programs" title={s.content.title} lead={s.content.lead || undefined} />
          <div className="max-w-2xl border-t-2 border-ink pt-6">
            <h3 className="display text-3xl sm:text-4xl">{HOME.programs.empty.title}</h3>
            <p className="mt-3 text-lg text-muted">{HOME.programs.empty.body}</p>
            <div className="mt-6"><ButtonLink href="/apply">Share your details</ButtonLink></div>
          </div>
        </Section>
      ) };
      const items = pickItems(b.programs, c.ids, limit("programs")); return cardsSection(s, items.map((p) => <ProgramCard key={p.id} program={p} />), b.programs.length, SEE_ALL.programs); }
    case "certifications": { const items = pickItems(b.certifications, c.ids, limit("certifications")); return cardsSection(s, items.map((x) => <CertificationCard key={x.id} cert={x} />), b.certifications.length, SEE_ALL.certifications); }
    case "internships": { const items = pickItems(b.internships, c.ids, limit("internships")); return cardsSection(s, items.map((x) => <InternshipCard key={x.id} internship={x} />), b.internships.length, SEE_ALL.internships); }
    case "projects": { const items = pickItems(b.projects, c.ids, limit("projects")); return cardsSection(s, items.map((x) => <ProjectCard key={x.id} project={x} />), b.projects.length, SEE_ALL.projects); }
    case "stories": { const items = pickItems(b.stories, c.ids, limit("stories")); return cardsSection(s, items.map((x) => <StoryCard key={x.id} story={x} />), b.stories.length, SEE_ALL.stories); }
    case "mentors": { const items = pickItems(b.mentors, c.ids, limit("mentors")); return cardsSection(s, items.map((x) => <MentorCard key={x.id} mentor={x} />), b.mentors.length, SEE_ALL.mentors); }
    case "events": {
      // Without picks, only events still ahead are shown; a picked event is shown even after it has ended.
      const upcoming = b.events.filter((e) => e.phase !== "completed" && !eventHasEnded(e));
      const items = pickItems(b.events, c.ids, limit("events"), upcoming);
      return cardsSection(s, items.map((x) => <EventCard key={x.id} event={x} />), b.events.length, SEE_ALL.events);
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
      const pool = b.faqs.length ? pickItems(b.faqs, c.ids, limit("faqs")) : DEFAULT_FAQS.slice(0, limit("faqs"));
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
          <InView threshold={0.2}>
            <div className="mx-auto max-w-4xl text-center">
              <h2 id={id} className="reveal display text-5xl sm:text-7xl lg:text-8xl">{c.title}</h2>
              {c.lead && <p className="reveal mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl" style={{ ["--d" as string]: ".1s" }}>{c.lead}</p>}
              <div className="reveal mt-9 flex flex-wrap justify-center gap-3" style={{ ["--d" as string]: ".2s" }}>
                <ButtonLink href={c.primary.href} event={ctaEvent(c.primary.href)} eventProps={{ cta_id: "closing" }}>{c.primary.label}</ButtonLink>
                <ButtonLink href={c.secondary.href} variant="secondary" event={ctaEvent(c.secondary.href)} eventProps={{ cta_id: "closing" }}>{c.secondary.label}</ButtonLink>
              </div>
            </div>
          </InView>
        </Section>
      ) };
    default:
      return null;
  }
}

/**
 * The whole homepage from resolved sections: the hero, then every enabled section that has something to show, through rhythm() so the tones
 * alternate and the last one is white. Used by the real home page and by the admin preview, so what you preview is what visitors get.
 */
export function HomeView({ sections, bundle }: { sections: HomeSection[]; bundle: HomeBundle }) {
  const hero = sections.find((s) => s.key === "hero");
  const items = sections.filter((s) => s.key !== "hero" && s.isEnabled).map((s) => build(s, bundle)).filter((x): x is RhythmItem => x !== null);
  return (
    <>
      <Hero title={hero?.content.title} lead={hero?.content.lead} primary={hero?.content.primary} secondary={hero?.content.secondary} imagePath={hero?.imagePath} />
      {rhythm(items)}
    </>
  );
}
