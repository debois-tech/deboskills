import Image from "next/image";
import Link from "next/link";
import { mediaUrl } from "@/lib/admin/media";
import type { Certification } from "@/lib/data/types";
import { Badge, Tag } from "./ui";

/** One certification in the catalogue. The whole card is the link; the provider is always shown as the issuer. */
export function CertificationCard({ cert: c }: { cert: Certification }) {
  const badge = mediaUrl(c.badgePath);
  const offers = [c.prepAvailable && "Preparation available", c.examGuidance && "Exam guidance", c.examFeeIncluded && "Exam fee included", c.practiceTests && "Practice tests"].filter(Boolean) as string[];
  return (
    <article className="group relative flex flex-col rounded-[var(--radius)] border border-line bg-wash p-6 transition-colors duration-200 hover:border-brand-text sm:p-8">
      <div className="flex items-start gap-4">
        {badge && <Image src={badge} alt="" width={72} height={72} className="size-[72px] shrink-0 object-contain" />}
        <div className="flex flex-wrap items-center gap-2">
          {c.isFeatured && <Badge>Featured</Badge>}
          {c.category && <Tag>{c.category}</Tag>}
        </div>
      </div>
      <h3 className="display mt-5 text-3xl sm:text-4xl">
        <Link href={`/certifications/${c.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-[var(--radius)]">{c.name}</Link>
      </h3>
      <p className="mt-2 text-[15px] font-semibold text-muted">{c.provider ? `Issued by ${c.provider.name}` : "Issued by its provider"}</p>
      {c.summary && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{c.summary}</p>}
      {offers.length > 0 && <ul aria-label="What DeboSkills offers" className="mt-5 flex flex-wrap gap-2">{offers.map((o) => <li key={o}><Tag>{o}</Tag></li>)}</ul>}
      <div className="mt-auto flex justify-end pt-8">
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-[background-color,color,border-color,transform] duration-200 group-hover:-translate-y-px group-hover:border-glow group-hover:bg-glow group-hover:text-forest">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><path d="M4 14L14 4M6 4h8v8" /></svg>
        </span>
      </div>
    </article>
  );
}
