import type { LegalSection } from "@/content/pages";
import { Prose } from "./Prose";
import { rhythm } from "./rhythm";
import { PageHero, Section } from "./ui";

/** Shared layout for the privacy notice and terms. Shows an honest "draft" notice until the page is marked reviewed (in /admin/pages, or LEGAL_REVIEWED for the typed default). */
export function LegalPage({ title, lead, sections, reviewed }: { title: string; lead: string; sections: LegalSection[]; reviewed: boolean }) {
  return (
    <>
      <PageHero title={title} lead={lead} />
      {rhythm([{
        key: "legal",
        render: (theme) => (
          <Section key="legal" theme={theme} labelledBy="legal-body">
            <h2 id="legal-body" className="sr-only">{title}</h2>
            {!reviewed && (
              <p role="note" className="mb-8 max-w-3xl rounded-[var(--radius)] border border-line-strong p-4 text-[15px]">
                <strong>Draft.</strong> This text is waiting for review by DeboisTech and may change before launch.
              </p>
            )}
            <Prose>
              {sections.map((s, i) => (
                <section key={i} aria-labelledby={s.heading ? `l-${i}` : undefined}>
                  {s.heading && <h3 id={`l-${i}`} className="mt-10 text-2xl font-extrabold">{s.heading}</h3>}
                  {s.paragraphs.map((p, j) => <p key={j} className="mt-3 leading-relaxed">{p}</p>)}
                </section>
              ))}
            </Prose>
          </Section>
        ),
      }])}
    </>
  );
}
