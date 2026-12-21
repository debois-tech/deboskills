import { ApplyForm } from "@/components/ApplyForm";
import { raisedClass } from "@/components/bento/Tiles";
import { rhythm } from "@/components/rhythm";
import { PageHero, Section } from "@/components/ui";
import { APPLY } from "@/content/pages";
import { getCertificationOptions, getProgramOptions } from "@/lib/data/public";
import { getSiteSettings } from "@/lib/data/site";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Apply", APPLY.lead, "/apply"); }

// ?program=, ?certification= and ?intent= are read in the browser (ApplyForm), so this page stays cached.
export default async function ApplyPage() {
  const [programs, certifications, site] = await Promise.all([getProgramOptions(), getCertificationOptions(), getSiteSettings()]);
  return (
    <>
      <PageHero title={APPLY.title} lead={APPLY.lead} />
      {rhythm([{
        key: "form",
        render: (theme) => (
          <Section key="form" theme={theme} labelledBy="apply-form-title">
            <h2 id="apply-form-title" className="sr-only">Application form</h2>
            <div className={`${raisedClass} max-w-3xl p-5 sm:p-8`}><ApplyForm programs={programs} certifications={certifications} contactEmail={site.email} /></div>
          </Section>
        ),
      }])}
    </>
  );
}
