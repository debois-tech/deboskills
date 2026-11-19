import { LEGAL_REVIEWED, type LegalSection } from "@/content/pages";
import { Prose } from "./Prose";
import { rhythm } from "./rhythm";
import { PageHero, Section } from "./ui";

/** Shared layout for the privacy notice and terms. Shows an honest "draft" notice until LEGAL_REVIEWED is flipped in content/pages.ts. */
export function LegalPage({ title, lead, sections }: { title: string; lead: string; sections: LegalSection[] }) {
  return (
    <>
      <PageHero title={title} lead={lead} />
      {rhythm([{
        key: "legal",
        render: (theme) => (
          <Section key="legal" theme={theme} labelledBy="legal-body">
            <h2 id="legal-body" className="sr-only">{title}</h2>
            {!LEGAL_REVIEWED && (
              <p role="note" className="mb-8 max-w-3xl rounded-[var(--radius)] border border-line-strong p-4 text-[15px]">
                <strong>Draft.</strong> This text is waiting for review by DeboisTech and may change before launch.
              </p>
            )}
            <Prose>
              {sections.map((s) => (
                <section key={s.heading} aria-labelledby={`l-${s.heading}`}>
                  <h3 id={`l-${s.heading}`} className="mt-10 text-2xl font-extrabold">{s.heading}</h3>
                  {s.paragraphs.map((p) => <p key={p} className="mt-3 leading-relaxed">{p}</p>)}
                </section>
              ))}
            </Prose>
          </Section>
        ),
      }])}
    </>
  );
}
