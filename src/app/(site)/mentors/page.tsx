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

function MentorTile({ m }: { m: Mentor }) {
  const photo = mediaUrl(m.photoPath);
  const links = ([["LinkedIn", m.linkedinUrl], ["GitHub", m.githubUrl], ["Website", m.websiteUrl]] as const).filter(([, url]) => url);
  return (
    <article className={`${tileClass} flex h-full flex-col p-3`}>
      <div className={`relative overflow-hidden rounded-[var(--radius)] bg-forest-3 aspect-square`}>
        {photo
          ? <Image src={photo} alt="" fill sizes="(min-width:1024px) 400px, 92vw" className="object-cover" />
          : <span aria-hidden className="display absolute inset-0 flex items-center justify-center text-7xl text-brand-text">{m.name.slice(0, 1).toUpperCase()}</span>}
      </div>
      <div className="p-3 pt-4">
        <h3 className="display text-2xl">{m.name}</h3>
        {m.designation && <p className="mt-1 text-sm font-semibold text-muted">{m.designation}</p>}
        {m.expertise.length > 0 && <ul aria-label="Expertise" className="mt-3 flex flex-wrap gap-1.5">{m.expertise.map((x) => <li key={x} className="rounded-full bg-forest-3 px-2.5 py-0.5 text-xs font-semibold">{x}</li>)}</ul>}
        {m.bio && <p className="mt-3 text-[15px] leading-relaxed text-muted">{m.bio}</p>}
        {m.experience && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed"><span className="font-semibold">Experience: </span>{m.experience}</p>}
        {m.programs.length > 0 && <p className="mt-3 text-[15px]"><span className="font-semibold">Teaches: </span>{m.programs.map((p) => p.title).join(", ")}</p>}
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
                <ul className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {mentors.map((m) => <li key={m.id} className="flex flex-col [&>*]:flex-1"><MentorTile m={m} /></li>)}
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
