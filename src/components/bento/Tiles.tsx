import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, chipPill } from "@/components/ui";
import { mediaUrl } from "@/lib/admin/media";
import type { TileItem } from "@/lib/student/items";

/**
 * Three surfaces, so a view has a hierarchy instead of a pile of equal boxes. Colours come from tokens: dark on a dark section, light on a white one.
 *  tileClass    the default card: a faint fill with a hairline.
 *  raisedClass  THE surface you act on (price + enroll, attend, the form): one per view, lifted by a shadow.
 *  quietClass   something inside a card (a row, a step): fill only, no outline, so cards never nest outlines.
 */
export const tileClass = "rounded-[var(--radius-lg)] border border-line-soft bg-wash";
export const raisedClass = "rounded-[var(--radius-lg)] border border-line bg-raised shadow-[var(--shadow-raise)]";
export const quietClass = "rounded-[var(--radius)] bg-paper outline outline-1 -outline-offset-1 outline-transparent"; // transparent outline: invisible, but forced-colors mode draws it, and it adds no size
const lift = "transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-line-strong";
export const chipClass = chipPill;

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
    <H className={`display ${size === "lg" ? "text-h2" : size === "row" ? "text-h4" : "text-h3"}`}>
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
        {item.price && <p className="text-sm font-semibold">{item.price}</p>}
      </div>
    </article>
  );
  return (
    <article className={`${tileClass} ${lift} relative flex h-full flex-col p-3`}>
      <Cover path={item.imagePath} contain={item.contain} priority={priority} className={`rounded-[var(--radius)] ${size === "lg" ? "min-h-48 flex-1 sm:min-h-64" : "aspect-[16/10]"}`} />
      <div className="flex flex-1 flex-col gap-2.5 p-3 pt-4">
        {chips}
        {title}
        {item.text && <p className={`text-ui text-muted ${size === "lg" ? "line-clamp-3" : "line-clamp-2"}`}>{item.text}</p>}
        {item.price && <p className="mt-auto pt-1 text-sm font-semibold">{item.price}</p>}
      </div>
    </article>
  );
}

/** A responsive grid of tiles. */
export function TileGrid({ items, as, priority = 0 }: { items: TileItem[]; as?: "h2" | "h3"; /** how many leading tiles get a preloaded cover (the first row) */ priority?: number }) {
  return (
    <ul className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i, n) => <li key={i.id} className="flex flex-col [&>*]:flex-1"><ItemTile item={i} as={as} priority={n < priority} /></li>)}
    </ul>
  );
}

/** Honest empty state inside a tile. */
export function EmptyTile({ title, body, children, as: H = "h2" }: { title: string; body: string; children?: ReactNode; as?: "h2" | "h3" }) {
  return (
    <div className={`${tileClass} max-w-2xl p-6 sm:p-8`}>
      <H className="display text-h3">{title}</H>
      <p className="mt-2 text-prose text-muted">{body}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
