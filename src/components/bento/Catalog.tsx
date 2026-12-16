"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { buttonClass } from "@/components/ui";
import { splitForYou, type TileItem } from "@/lib/student/items";
import { ItemTile, TileGrid, tileClass } from "./Tiles";
import { useMe } from "./useMe";

/** A list of programs, events or certifications. For someone with interests, the matching ones come first as a bento row; everything else stays below. */
export function Catalog({ items, all }: { items: TileItem[]; all: string }) {
  const me = useMe();
  const { forYou, rest } = splitForYou(items, me?.signedIn ? me.interestIds : []);
  if (!forYou.length) return <><h2 className="sr-only">{all}</h2><TileGrid items={items} /></>;
  const [first, ...more] = forYou;
  return (
    <>
      <h2 className="display mb-6 text-3xl sm:text-4xl">For you</h2>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <ItemTile item={first} size="lg" />
        <div className="grid content-start gap-4">
          {more.slice(0, 2).map((i) => <ItemTile key={i.id} item={i} size="row" />)}
          <div className={`${tileClass} p-5`}>
            <p className="font-semibold">Picked from your interests.</p>
            <Link href="/account#interests" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand-text underline underline-offset-4">Change what you see first</Link>
          </div>
        </div>
      </div>
      {more.length > 2 && <div className="mt-4"><TileGrid items={more.slice(2)} /></div>}
      {rest.length > 0 && (
        <>
          <h2 className="display mb-6 mt-14 text-3xl sm:text-4xl">Everything else</h2>
          <TileGrid items={rest} />
        </>
      )}
    </>
  );
}

const FILTERS = [
  { key: "online", label: "Online", test: (i: TileItem) => i.mode === "online" || i.mode === "hybrid" },
  { key: "offline", label: "In person", test: (i: TileItem) => i.mode === "offline" || i.mode === "hybrid" },
  { key: "free", label: "Free", test: (i: TileItem) => i.free },
  { key: "paid", label: "Paid", test: (i: TileItem) => !i.free },
];

/** The "Search and filter" popup. A native modal <dialog>: focus trapping and Escape come with it. Every ticked chip narrows the list. */
export function SearchTiles({ items }: { items: TileItem[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const me = useMe();
  const [q, setQ] = useState("");
  const [on, setOn] = useState<string[]>([]);
  const interests = me?.signedIn ? me.interestIds : [];
  const chips = [...(interests.length ? [{ key: "mine", label: "My interests", test: (i: TileItem) => i.tagIds.some((t) => interests.includes(t)) }] : []), ...FILTERS];
  const needle = q.trim().toLowerCase();
  const found = items.filter((i) => (!needle || `${i.title} ${i.text} ${i.chips.join(" ")}`.toLowerCase().includes(needle)) && chips.every((c) => !on.includes(c.key) || c.test(i)));
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={buttonClass("secondary")}>Search and filter</button>
      <dialog ref={ref} aria-label="Search and filter" onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
        className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-[var(--radius-lg)] border border-line bg-wash p-0 text-ink backdrop:bg-black/70">
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <label className="block flex-1">
              <span className="sr-only">Search</span>
              <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or topic"
                className="block min-h-12 w-full rounded-full border border-line-strong bg-paper px-5 text-ink" />
            </label>
            <button type="button" onClick={() => ref.current?.close()} className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted hover:text-ink">Close</button>
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {chips.map((c) => {
              const active = on.includes(c.key);
              return (
                <li key={c.key}>
                  <button type="button" aria-pressed={active} onClick={() => setOn(active ? on.filter((k) => k !== c.key) : [...on, c.key])}
                    className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${active ? "border-glow bg-glow text-forest" : "border-line-strong text-muted hover:text-ink"}`}>{c.label}</button>
                </li>
              );
            })}
          </ul>
          <p role="status" className="mt-5 text-sm text-muted">{found.length} {found.length === 1 ? "result" : "results"}</p>
          <ul className="mt-2 max-h-[45dvh] space-y-2 overflow-y-auto">
            {found.map((i) => (
              <li key={i.id}>
                <Link href={i.href} onClick={() => ref.current?.close()} className="flex min-h-14 items-center justify-between gap-4 rounded-[var(--radius)] border border-line bg-paper px-4 py-2 hover:border-brand-text">
                  <span className="min-w-0"><span className="block font-semibold">{i.title}</span>{i.chips.length > 0 && <span className="block truncate text-xs text-muted">{i.chips.join(", ")}</span>}</span>
                  <span className="shrink-0 text-sm font-semibold text-brand-text">{i.price}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
