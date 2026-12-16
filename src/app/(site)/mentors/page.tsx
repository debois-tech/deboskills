import Image from "next/image";
import { EmptyTile, tileClass } from "@/components/bento/Tiles";
import { rhythm } from "@/components/rhythm";
import { ButtonLink, PageHero, Section } from "@/components/ui";
import { MENTORS_PAGE } from "@/content/pages";
import { mediaUrl } from "@/lib/admin/media";
import { getPublishedMentors } from "@/lib/data/public";
import type { Mentor } from "@/lib/data/types";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Mentors", "The mentors and instructors behind DeboSkills programs: their expertise, experience and the programs they teach.", "/mentors"); }

function MentorTile({ m, big }: { m: Mentor; big: boolean }) {
  const photo = mediaUrl(m.photoPath);
  const links = ([["LinkedIn", m.linkedinUrl], ["GitHub", m.githubUrl], ["Website", m.websiteUrl]] as const).filter(([, url]) => url);
  return (
    <article className={`${tileClass} flex h-full flex-col p-3`}>
      <div className={`relative overflow-hidden rounded-[var(--radius)] bg-forest-3 ${big ? "min-h-64 flex-1" : "aspect-square"}`}>
        {photo
          ? <Image src={photo} alt="" fill sizes={big ? "(min-width:1024px) 500px, 92vw" : "(min-width:1024px) 360px, 92vw"} className="object-cover" />
          : <span aria-hidden className="display absolute inset-0 flex items-center justify-center text-7xl text-brand-text">{m.name.slice(0, 1).toUpperCase()}</span>}
      </div>
      <div className="p-3 pt-4">
        <h3 className="display text-2xl">{m.name}</h3>
        {m.designation && <p className="mt-1 text-sm font-semibold text-muted">{m.designation}</p>}
        {m.bio && <p className="mt-3 text-[15px] leading-relaxed text-muted">{m.bio}</p>}
        {links.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {links.map(([label, url]) => (
              <li key={label}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-4 text-sm font-semibold hover:border-brand-text hover:text-brand-text">{label}<span className="sr-only"> of {m.name} (opens in a new tab)</span></a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export default async function MentorsPage() {
  const mentors = await getPublishedMentors();
  return (
    <>
      <PageHero title={MENTORS_PAGE.title} lead={MENTORS_PAGE.lead} />
      {rhythm([{
        key: "list",
        render: (theme) => (
          <Section key="list" theme={theme} labelledBy="mentor-list" className="!pt-10">
            {mentors.length ? (
              <>
                <h2 id="mentor-list" className="sr-only">Mentors</h2>
                <ul className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]">
                  {mentors.map((m, i) => <li key={m.id} className="flex flex-col [&>*]:flex-1"><MentorTile m={m} big={i === 0 && mentors.length > 2} /></li>)}
                </ul>
              </>
            ) : (
              <EmptyTile title={MENTORS_PAGE.empty.title} body={MENTORS_PAGE.empty.body}><ButtonLink href="/contact">Ask a question</ButtonLink></EmptyTile>
            )}
          </Section>
        ),
      }])}
    </>
  );
}
