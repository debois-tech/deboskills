import { FAQAccordion } from "@/components/FAQAccordion";
import { rhythm } from "@/components/rhythm";
import { ButtonLink, PageHero, Section } from "@/components/ui";
import { DEFAULT_FAQS } from "@/content/pages";
import { getGlobalFaqs, getPublishedPrograms } from "@/lib/data/public";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("FAQs", "Answers to common questions about applying to DeboSkills programs.", "/faqs"); }

export default async function FaqsPage() {
  const [global, programs] = await Promise.all([getGlobalFaqs(), getPublishedPrograms()]);
  const groups = [
    { title: "General", items: (global.length ? global : [...DEFAULT_FAQS]).map((f) => ({ question: f.question, answer: f.answer })) },
    ...programs
      .map((p) => ({ title: p.title, items: p.faqs.filter((f) => f.isPublished).map((f) => ({ question: f.question, answer: f.answer })) }))
      .filter((g) => g.items.length),
  ];
  const all = groups.flatMap((g) => g.items);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: all.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero title="Frequently asked questions." lead="If your question is not here, ask us and we will answer it.">
        <ButtonLink href="/contact" variant="secondary" event="click_enquire_now" eventProps={{ cta_id: "faqs" }}>Ask a question</ButtonLink>
      </PageHero>
      {rhythm([{
        key: "faqs",
        render: (theme) => (
          <Section key="faqs" theme={theme} labelledBy="faq-groups">
            <h2 id="faq-groups" className="sr-only">Questions by topic</h2>
            <div className="max-w-3xl space-y-12">
              {groups.map((g) => (
                <div key={g.title}>
                  <h3 className="display mb-4 text-2xl sm:text-3xl">{g.title}</h3>
                  <FAQAccordion items={g.items} />
                </div>
              ))}
            </div>
          </Section>
        ),
      }])}
    </>
  );
}
