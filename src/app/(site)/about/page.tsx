import { InView } from "@/components/InView";
import { rhythm } from "@/components/rhythm";
import { ButtonLink, PageHero, Section, SectionHeader } from "@/components/ui";
import { ABOUT } from "@/content/pages";
import { SITE } from "@/content/site";
import { getPage } from "@/lib/data/pages";
import { parseParagraphs } from "@/lib/page-body";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("About", ABOUT.lead, "/about"); }

/** Title, lead and story text come from /admin/pages when saved; the audiences and parent-company sections keep the typed content. */
export default async function AboutPage() {
  const page = await getPage("about");
  const story = page?.body.trim() ? parseParagraphs(page.body) : ABOUT.story.paragraphs;
  return (
    <>
      <PageHero title={page?.title || ABOUT.title} lead={page?.lead || ABOUT.lead} />
      {rhythm([
        {
          key: "story",
          render: (theme) => (
            <Section key="story" theme={theme} labelledBy="story">
              <SectionHeader id="story" title={ABOUT.story.title} />
              <div className="max-w-2xl space-y-5 text-lg leading-relaxed">{story.map((t, i) => <p key={i}>{t}</p>)}</div>
            </Section>
          ),
        },
        {
          key: "audiences",
          render: (theme) => (
            <Section key="audiences" theme={theme} labelledBy="audiences">
              <SectionHeader id="audiences" title={ABOUT.audiences.title} />
              <InView threshold={0.1}>
                <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
                  {ABOUT.audiences.items.map((a, i) => (
                    <li key={a.name} className="reveal border-t-2 border-ink pt-5" style={{ ["--d" as string]: `${i * 0.08}s` }}>
                      <h3 className="display text-2xl sm:text-3xl">{a.name}</h3>
                      <p className="mt-2 max-w-md text-lg text-muted">{a.body}</p>
                    </li>
                  ))}
                </ul>
              </InView>
            </Section>
          ),
        },
        {
          key: "parent",
          render: (theme) => (
            <Section key="parent" theme={theme} labelledBy="parent">
              <SectionHeader id="parent" title={ABOUT.parent.title} lead={ABOUT.parent.lead} />
              <ButtonLink href={SITE.parent.url} variant="secondary">Visit DeboisTech</ButtonLink>
            </Section>
          ),
        },
      ])}
    </>
  );
}
