import Image from "next/image";
import Link from "next/link";
import { LEVEL_LABEL, MODE_LABEL, nextBatch, type Program } from "@/lib/data/types";
import { mediaUrl } from "@/lib/admin/media";
import { formatDate, priceOf } from "@/lib/format";
import { Badge, Tag } from "./ui";

/** One program in the catalogue. The whole card is the link (stretched title link); nothing nests another interactive element. */
export function ProgramCard({ program: p }: { program: Program }) {
  const img = mediaUrl(p.imagePath);
  const next = nextBatch(p.batches);
  const price = priceOf(p);
  const meta = [p.duration, p.mode && MODE_LABEL[p.mode], p.level && LEVEL_LABEL[p.level]].filter(Boolean) as string[];
  return (
    <article className="group relative flex flex-col rounded-[var(--radius)] border border-line bg-wash p-6 transition-colors duration-200 hover:border-brand-text sm:p-8">
      {img && (
        <div className="relative -mx-2 -mt-2 mb-6 aspect-[16/9] overflow-hidden rounded-[var(--radius-sm)]">
          <Image src={img} alt="" fill sizes="(min-width:768px) 560px, 92vw" className="object-cover" />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {p.isFeatured && <Badge>Featured</Badge>}
        {p.category && <Tag>{p.category}</Tag>}
        {p.isSample && <Badge>Sample</Badge>}
      </div>
      <h3 className="display mt-5 text-3xl sm:text-4xl">
        <Link href={`/programs/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-[var(--radius)]">{p.title}</Link>
      </h3>
      {p.summary && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{p.summary}</p>}
      {meta.length > 0 && <p className="mt-6 font-mono text-[13px] text-muted">{meta.join("  /  ")}</p>}
      {p.tools.length > 0 && <ul aria-label="Technologies" className="mt-4 flex flex-wrap gap-2">{p.tools.slice(0, 4).map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>}
      {price && <p className="mt-4 text-lg font-semibold">{price.pay}{price.list && <span className="ml-2 text-base font-normal text-muted line-through"><span className="sr-only">Was </span>{price.list}</span>}</p>}
      <div className="mt-auto flex items-end justify-between gap-4 pt-8">
        <p className="text-sm text-muted">{next ? `Next batch: ${next.startDate ? formatDate(next.startDate) : "date to be announced"}` : "Batches announced soon"}</p>
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-[background-color,color,border-color,transform] duration-200 group-hover:-translate-y-px group-hover:border-glow group-hover:bg-glow group-hover:text-forest">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><path d="M4 14L14 4M6 4h8v8" /></svg>
        </span>
      </div>
    </article>
  );
}
