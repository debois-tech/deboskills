import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import { mediaUrl } from "@/lib/admin/media";
import type { TileItem } from "@/lib/student/items";

/** The one card surface of the bento design. Colours come from tokens, so it is dark on a dark section and light on a white one. */
export const tileClass = "rounded-[var(--radius-lg)] border border-line bg-wash";
const lift = "transition-transform duration-300 hover:-translate-y-0.5";
export const chipClass = "inline-flex min-h-7 items-center rounded-full border border-line-strong px-3 text-xs font-semibold text-muted";

/** A cover image from the media library, or a quiet green wash while the item has none. `contain` is for logos: shown whole, with room around them. */
export function Cover({ path, className = "", priority = false, contain = false, sizes = "(min-width:1024px) 560px, 92vw" }: { path: string; className?: string; priority?: boolean; contain?: boolean; sizes?: string }) {
  const src = mediaUrl(path);
  return (
    <div aria-hidden className={`relative overflow-hidden bg-forest-3 ${className}`}>
      {src
        ? <Image src={src} alt="" fill preload={priority} sizes={sizes} className={contain ? "object-contain p-[8%]" : "object-cover"} />
        : <div className="absolute inset-0 bg-[radial-gradient(120%_140%_at_0%_0%,rgba(74,174,94,0.38),transparent_62%),radial-gradient(90%_110%_at_100%_100%,rgba(74,174,94,0.16),transparent_60%)]" />}
    </div>
  );
}

/**
 * One program, event or certification. `lg` is the big tile of a bento row, `row` the compact horizontal one, `md` the grid card.
 * The title link is stretched over the whole tile, so the tile is one click target with one accessible name.
 */
export function ItemTile({ item, size = "md", as: H = "h3", priority = false }: { item: TileItem; size?: "lg" | "md" | "row"; as?: "h2" | "h3"; /** preload the cover: for tiles in the first screenful */ priority?: boolean }) {
  const title = (
    <H className={`display ${size === "lg" ? "text-3xl sm:text-4xl" : size === "row" ? "text-xl" : "text-2xl"}`}>
      <Link href={item.href} className="after:absolute after:inset-0 after:rounded-[var(--radius-lg)]">{item.title}</Link>
    </H>
  );
  const chips = (
    <ul className="flex flex-wrap gap-1.5">
      {item.chips.map((c) => <li key={c} className={chipClass}>{c}</li>)}
      {item.sample && <li><Badge>Sample</Badge></li>}
    </ul>
  );
  if (size === "row") return (
    <article className={`${tileClass} ${lift} relative grid grid-cols-[6.5rem_1fr] gap-4 p-3 sm:grid-cols-[8.5rem_1fr]`}>
      <Cover path={item.imagePath} contain={item.contain} sizes="140px" className="min-h-24 rounded-[var(--radius)]" />
      <div className="flex min-w-0 flex-col justify-center gap-2 py-1">
        {title}
        {item.when && <p className="text-sm text-muted">{item.when}</p>}
        {item.price && <p className="text-sm font-semibold text-brand-text">{item.price}</p>}
      </div>
    </article>
  );
  return (
    <article className={`${tileClass} ${lift} relative flex h-full flex-col p-3`}>
      <Cover path={item.imagePath} contain={item.contain} priority={priority} className={`rounded-[var(--radius)] ${size === "lg" ? "min-h-48 flex-1 sm:min-h-64" : "aspect-[16/10]"}`} />
      <div className="flex flex-col gap-3 p-3 pt-4">
        {chips}
        {title}
        {item.text && <p className={`text-[15px] leading-relaxed text-muted ${size === "lg" ? "line-clamp-3" : "line-clamp-2"}`}>{item.text}</p>}
        {item.price && <p className="text-sm font-semibold text-brand-text">{item.price}</p>}
      </div>
    </article>
  );
}

/** A responsive grid of tiles. */
export function TileGrid({ items, as, priority = 0 }: { items: TileItem[]; as?: "h2" | "h3"; /** how many leading tiles get a preloaded cover (the first row) */ priority?: number }) {
  return (
    <ul className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i, n) => <li key={i.id} className="flex flex-col [&>*]:flex-1"><ItemTile item={i} as={as} priority={n < priority} /></li>)}
    </ul>
  );
}

/** Honest empty state inside a tile. */
export function EmptyTile({ title, body, children, as: H = "h2" }: { title: string; body: string; children?: ReactNode; as?: "h2" | "h3" }) {
  return (
    <div className={`${tileClass} max-w-2xl p-6 sm:p-8`}>
      <H className="display text-3xl sm:text-4xl">{title}</H>
      <p className="mt-3 text-lg text-muted">{body}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
