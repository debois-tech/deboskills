import { LeadForm } from "@/components/LeadForm";
import { rhythm } from "@/components/rhythm";
import { PageHero, Section } from "@/components/ui";
import { APPLY } from "@/content/pages";
import type { Intent } from "@/content/site";
import { INTENTS } from "@/content/site";
import { getProgramOptions } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Apply", APPLY.lead, "/apply");

// Reads ?program= and ?intent=, so this page renders per request (the program list inside is still cheap and cached upstream).
export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ program?: string; intent?: string }> }) {
  const [{ program = "", intent }, programs] = await Promise.all([searchParams, getProgramOptions()]);
  const initialIntent: Intent = INTENTS.find((i) => i.value === intent)?.value ?? "learner";
  return (
    <>
      <PageHero title={APPLY.title} lead={APPLY.lead} />
      {rhythm([{
        key: "form",
        render: (theme) => (
          <Section key="form" theme={theme} labelledBy="apply-form-title">
            <h2 id="apply-form-title" className="sr-only">Application form</h2>
            <div className="max-w-3xl"><LeadForm programs={programs} initialIntent={initialIntent} initialProgram={program} /></div>
          </Section>
        ),
      }])}
    </>
  );
}
