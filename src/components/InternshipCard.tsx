import Link from "next/link";
import { INTERNSHIP_PHASE_LABEL, MODE_LABEL, internshipIsOpen, type Internship } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { Badge, Tag } from "./ui";

/** One internship in the listing. The whole card is the link; the phase is shown as text, never colour alone. */
export function InternshipCard({ internship: i }: { internship: Internship }) {
  const open = internshipIsOpen(i);
  const meta = [i.duration, i.mode && MODE_LABEL[i.mode], i.eligibility && `Eligibility: ${i.eligibility.split("\n")[0]}`].filter(Boolean) as string[];
  return (
    <article className="group relative flex flex-col rounded-[var(--radius)] border border-line bg-wash p-6 transition-colors duration-200 hover:border-brand-text sm:p-8">
      <div className="flex flex-wrap items-center gap-2">
        {i.isFeatured && <Badge>Featured</Badge>}
        <Tag>{open ? INTERNSHIP_PHASE_LABEL.open : i.phase === "open" ? INTERNSHIP_PHASE_LABEL.closed : INTERNSHIP_PHASE_LABEL[i.phase]}</Tag>
        {i.domain && <Tag>{i.domain}</Tag>}
      </div>
      <h3 className="display mt-5 text-3xl sm:text-4xl">
        <Link href={`/internships/${i.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-[var(--radius)]">{i.title}</Link>
      </h3>
      {i.summary && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{i.summary}</p>}
      {meta.length > 0 && <p className="mt-6 font-mono text-[13px] text-muted">{meta.join("  /  ")}</p>}
      <div className="mt-auto flex items-end justify-between gap-4 pt-8">
        <p className="text-sm text-muted">{i.applicationDeadline ? `Apply by ${formatDate(i.applicationDeadline)}` : open ? "Open for applications" : ""}</p>
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-[background-color,color,border-color,transform] duration-200 group-hover:-translate-y-px group-hover:border-glow group-hover:bg-glow group-hover:text-forest">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><path d="M4 14L14 4M6 4h8v8" /></svg>
        </span>
      </div>
    </article>
  );
}
