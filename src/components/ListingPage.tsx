import type { ReactNode } from "react";
import { InView } from "./InView";
import { rhythm, type RhythmItem } from "./rhythm";
import { ButtonLink, PageHero, Section } from "./ui";

export type ListingCopy = {
  title: string; lead: string;
  empty: { title: string; body: string };
  cta: { title: string; lead: string; primary: { label: string; href: string }; secondary: { label: string; href: string } };
};

/** A hero, one grid of cards (or an honest empty state when nothing is published) and a closing call to action. */
export function ListingPage({ copy, heading, cards }: { copy: ListingCopy; heading: string; cards: ReactNode[] }) {
  const items: RhythmItem[] = [];
  items.push(cards.length
    ? {
      key: "list",
      render: (theme) => (
        <Section key="list" theme={theme} labelledBy="list-title">
          <h2 id="list-title" className="sr-only">{heading}</h2>
          <InView threshold={0.05}><ul className="reveal grid items-stretch gap-6 md:grid-cols-2">{cards.map((c, i) => <li key={i} className="flex flex-col [&>*]:flex-1">{c}</li>)}</ul></InView>
        </Section>
      ),
    }
    : {
      key: "empty",
      render: (theme) => (
        <Section key="empty" theme={theme} labelledBy="empty-title">
          <div className="max-w-2xl border-t-2 border-ink pt-6">
            <h2 id="empty-title" className="display text-3xl sm:text-4xl">{copy.empty.title}</h2>
            <p className="mt-3 text-lg text-muted">{copy.empty.body}</p>
            <div className="mt-6"><ButtonLink href="/contact">Ask a question</ButtonLink></div>
          </div>
        </Section>
      ),
    });
  items.push({
    key: "cta",
    render: (theme) => (
      <Section key="cta" theme={theme} labelledBy="cta">
        <div className="mx-auto max-w-4xl text-center">
          <h2 id="cta" className="display text-5xl sm:text-7xl lg:text-8xl">{copy.cta.title}</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{copy.cta.lead}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink href={copy.cta.primary.href}>{copy.cta.primary.label}</ButtonLink>
            <ButtonLink href={copy.cta.secondary.href} variant="secondary">{copy.cta.secondary.label}</ButtonLink>
          </div>
        </div>
      </Section>
    ),
  });
  return (
    <>
      <PageHero title={copy.title} lead={copy.lead} />
      {rhythm(items)}
    </>
  );
}
