import { Catalog, SearchTiles } from "@/components/bento/Catalog";
import { EmptyTile } from "@/components/bento/Tiles";
import { rhythm } from "@/components/rhythm";
import { ButtonLink, PageHero, Section } from "@/components/ui";
import { CERTIFICATIONS_PAGE } from "@/content/pages";
import { getPublishedCertifications } from "@/lib/data/public";
import { seoMeta } from "@/lib/seo";
import { certItem } from "@/lib/student/items";

export function generateMetadata() { return seoMeta("Certifications", "Prepare for globally recognised technology certifications with DeboSkills. Each certification is issued by its provider.", "/certifications"); }

export default async function CertificationsPage() {
  const certs = await getPublishedCertifications();
  const items = certs.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)).map(certItem);
  return (
    <>
      <PageHero compact title={CERTIFICATIONS_PAGE.title} lead={CERTIFICATIONS_PAGE.lead}>{items.length > 0 && <SearchTiles items={items} />}</PageHero>
      {rhythm([
        {
          key: "list",
          render: (theme) => (
            <Section key="list" theme={theme} className="!pt-4">
              {items.length
                ? <Catalog items={items} all="All certifications" />
                : <EmptyTile title={CERTIFICATIONS_PAGE.empty.title} body={CERTIFICATIONS_PAGE.empty.body}><ButtonLink href="/contact" variant="secondary">Ask a question</ButtonLink></EmptyTile>}
            </Section>
          ),
        },
        {
          key: "cta",
          render: (theme) => (
            <Section key="cta" theme={theme} labelledBy="cta">
              <div className="rounded-[var(--radius-lg)] border border-line bg-wash p-6 sm:p-12">
                <h2 id="cta" className="display text-4xl sm:text-6xl">{CERTIFICATIONS_PAGE.cta.title}</h2>
                <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">{CERTIFICATIONS_PAGE.cta.lead}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <ButtonLink href={CERTIFICATIONS_PAGE.cta.primary.href} event="click_enquire_now" eventProps={{ cta_id: "certifications_closing" }}>{CERTIFICATIONS_PAGE.cta.primary.label}</ButtonLink>
                  <ButtonLink href={CERTIFICATIONS_PAGE.cta.secondary.href} variant="secondary">{CERTIFICATIONS_PAGE.cta.secondary.label}</ButtonLink>
                </div>
              </div>
            </Section>
          ),
        },
      ])}
    </>
  );
}
