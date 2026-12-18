import { formatDateTime, formatInr, priceOf } from "@/lib/format";
import { EVENT_TYPE_LABEL, MODE_LABEL, type Certification, type DeliveryMode, type Program, type SiteEvent } from "@/lib/data/types";

/** A program, event or certification as the tiles and the search box see it. Plain data, so it can be passed to client components. */
export type TileItem = {
  id: string; href: string; title: string; text: string; imagePath: string; chips: string[]; price: string;
  free: boolean; mode: DeliveryMode | null; tagIds: string[]; sample?: boolean;
  /** events only: shown on the compact row tile, which has no chips */
  when?: string;
  /** the image is a logo, so it is fitted whole instead of cropped */
  contain?: boolean;
};

export function programPrice(p: Pick<Program, "isPaid" | "feeAmount" | "discountedFeeAmount">): string {
  return p.isPaid ? (priceOf(p)?.pay ?? "Price on request") : "Free";
}
export const paidPrice = (x: { isPaid: boolean; price: number | null }) => (!x.isPaid ? "Free" : x.price ? formatInr(x.price) : "Price on request");

export const programItem = (p: Program): TileItem => ({
  id: p.id, href: `/programs/${p.slug}`, title: p.title, text: p.summary, imagePath: p.imagePath || p.bannerPath,
  chips: [p.mode && MODE_LABEL[p.mode], p.duration].filter((x): x is string => Boolean(x)),
  price: "", free: !p.isPaid && !p.talkToUs, mode: p.mode, tagIds: p.tagIds, sample: p.isSample,
});
export const eventItem = (e: SiteEvent): TileItem => {
  const when = e.startsAt ? formatDateTime(e.startsAt) : "Date to be announced";
  return {
    id: e.id, href: `/events/${e.slug}`, title: e.title, text: e.summary, imagePath: e.bannerPath,
    chips: [EVENT_TYPE_LABEL[e.type], when], when,
    price: paidPrice(e), free: !e.isPaid, mode: e.mode, tagIds: e.tagIds,
  };
};
export const certItem = (c: Certification): TileItem => ({
  id: c.id, href: `/certifications/${c.slug}`, title: c.name, text: c.summary, imagePath: c.bannerPath || c.badgePath, contain: !c.bannerPath && Boolean(c.badgePath),
  chips: c.provider ? [c.provider.name] : [], price: "", free: !c.isPaid && !c.talkToUs, mode: null, tagIds: c.tagIds,
});

export type TileFilter = { key: string; group: string; label: string; test: (i: TileItem) => boolean };
export const TILE_FILTERS: TileFilter[] = [
  { key: "online", group: "mode", label: "Online", test: (i) => i.mode === "online" || i.mode === "hybrid" },
  { key: "offline", group: "mode", label: "In person", test: (i) => i.mode === "offline" || i.mode === "hybrid" },
  { key: "free", group: "price", label: "Free", test: (i) => i.free },
  { key: "paid", group: "price", label: "Paid", test: (i) => !i.free },
];

/** Ticked chips are OR within a group (Free + Paid is both) and AND across groups (Free + Online is free online ones). */
export function matchesFilters(item: TileItem, ticked: TileFilter[]): boolean {
  return [...new Set(ticked.map((f) => f.group))].every((g) => ticked.some((f) => f.group === g && f.test(item)));
}

/** Items that share a tag with the person's interests first, in their original order, then everything else. */
export function splitForYou<T extends { tagIds: string[] }>(items: T[], interestIds: string[]): { forYou: T[]; rest: T[] } {
  const mine = new Set(interestIds);
  const forYou = items.filter((i) => i.tagIds.some((t) => mine.has(t)));
  return { forYou, rest: items.filter((i) => !forYou.includes(i)) };
}
