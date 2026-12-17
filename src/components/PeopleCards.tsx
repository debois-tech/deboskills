import Image from "next/image";
import Link from "next/link";
import { mediaUrl } from "@/lib/admin/media";
import type { Mentor, Story, StudentProject } from "@/lib/data/types";
import { paragraphs } from "@/lib/format";
import { Badge, Tag } from "./ui";

/** An outbound link that opens a new tab and says so to screen readers. */
function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-brand-text">{children}<span className="sr-only"> (opens in a new tab)</span></a>;
}

const card = "flex flex-col rounded-[var(--radius)] border border-line bg-wash p-6 sm:p-8";

/** A round photo, shown only when one was uploaded. Decorative: the name sits next to it. */
function Avatar({ path, size = 72 }: { path: string; size?: number }) {
  const src = mediaUrl(path);
  return src ? <Image src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} /> : null;
}

export function MentorCard({ mentor: m }: { mentor: Mentor }) {
  const bio = paragraphs(m.bio);
  return (
    <article className={card}>
      <div className="flex items-center gap-4">
        <Avatar path={m.photoPath} size={88} />
        <div className="min-w-0">
          {m.isFeatured && <Badge>Featured</Badge>}
          <h3 className="display mt-1 text-3xl [overflow-wrap:anywhere] sm:text-4xl">{m.name}</h3>
          {m.designation && <p className="mt-1 text-[15px] font-semibold text-muted">{m.designation}</p>}
        </div>
      </div>
      {m.expertise.length > 0 && <ul aria-label="Expertise" className="mt-5 flex flex-wrap gap-2">{m.expertise.map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul>}
      {bio.length > 0 && <div className="mt-5 space-y-3 text-[15px] leading-relaxed text-muted">{bio.map((t, i) => <p key={i}>{t}</p>)}</div>}
      {m.experience && <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed"><span className="font-semibold">Experience: </span>{m.experience}</p>}
      {m.programs.length > 0 && (
        <p className="mt-4 text-[15px]"><span className="font-semibold">Teaches: </span>
          {m.programs.map((p, i) => <span key={p.slug}>{i > 0 && ", "}<Link href={`/programs/${p.slug}`} className="underline underline-offset-4 hover:text-brand-text">{p.title}</Link></span>)}
        </p>
      )}
      {(m.linkedinUrl || m.githubUrl || m.websiteUrl) && (
        <p className="mt-auto flex flex-wrap gap-x-5 pt-4">
          {m.linkedinUrl && <Out href={m.linkedinUrl}>LinkedIn</Out>}{m.githubUrl && <Out href={m.githubUrl}>GitHub</Out>}{m.websiteUrl && <Out href={m.websiteUrl}>Website</Out>}
        </p>
      )}
    </article>
  );
}

export function StoryCard({ story: s }: { story: Story }) {
  return (
    <article className={card}>
      {s.isFeatured && <p className="mb-4"><Badge>Featured</Badge></p>}
      {s.quote && <blockquote className="text-lg leading-relaxed"><p className="whitespace-pre-line">{s.quote}</p></blockquote>}
      {s.achievement && <p className="mt-4 text-[15px] leading-relaxed text-muted"><span className="font-semibold text-ink">Outcome: </span>{s.achievement}</p>}
      <div className="mt-auto flex items-center gap-4 pt-6">
        <Avatar path={s.photoPath} />
        <div>
          <p className="font-semibold">{s.studentName}</p>
          {s.program && <p className="text-[15px] text-muted"><Link href={`/programs/${s.program.slug}`} className="underline underline-offset-4 hover:text-brand-text">{s.program.title}</Link>{s.batchCode && `, ${s.batchCode}`}</p>}
        </div>
      </div>
      {s.videoUrl && <p className="pt-2"><Out href={s.videoUrl}>Watch the video</Out></p>}
    </article>
  );
}

export function ProjectCard({ project: p }: { project: StudentProject }) {
  const img = mediaUrl(p.imagePath);
  const description = paragraphs(p.description);
  return (
    <article className={card}>
      {img && <div className="relative -mx-2 -mt-2 mb-6 aspect-[16/9] overflow-hidden rounded-[var(--radius-sm)]"><Image src={img} alt="" fill sizes="(min-width:768px) 560px, 92vw" className="object-cover" /></div>}
      {p.isFeatured && <p className="mb-3"><Badge>Featured</Badge></p>}
      <h3 className="display text-3xl [overflow-wrap:anywhere] sm:text-4xl">{p.title}</h3>
      {p.team && <p className="mt-2 text-[15px] font-semibold text-muted">By {p.team}</p>}
      {description.length > 0 && <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-muted">{description.map((t, i) => <p key={i}>{t}</p>)}</div>}
      {p.technologies.length > 0 && <ul aria-label="Technologies" className="mt-5 flex flex-wrap gap-2">{p.technologies.map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul>}
      {p.program && <p className="mt-4 text-[15px]"><span className="font-semibold">Program: </span><Link href={`/programs/${p.program.slug}`} className="underline underline-offset-4 hover:text-brand-text">{p.program.title}</Link></p>}
      {(p.repoUrl || p.liveUrl) && (
        <p className="mt-auto flex flex-wrap gap-x-6 pt-4">
          {p.repoUrl && <Out href={p.repoUrl}>GitHub</Out>}
          {p.liveUrl && <Out href={p.liveUrl}>Live demo</Out>}
        </p>
      )}
    </article>
  );
}
