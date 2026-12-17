"use client";
import Link from "next/link";
import { useState } from "react";
import type { TileItem } from "@/lib/student/items";
import { Catalog } from "./Catalog";
import { ItemTile, tileClass } from "./Tiles";

type Dated = { slug: string; title: string; day: string };
const MONTH = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Upcoming events as a month calendar beside their tiles, or as a plain list. `dated` carries each event's India-time day (YYYY-MM-DD). */
export function EventsView({ items, dated, today }: { items: TileItem[]; dated: Dated[]; today: string }) {
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [month, setMonth] = useState(() => (dated[0]?.day ?? today).slice(0, 7));
  // A day with several events opens a list of them under the calendar; a day with one links straight to it.
  const [picked, setPicked] = useState("");
  const pickedEvents = picked.startsWith(month) ? dated.filter((e) => e.day === picked) : [];
  const [y, m] = month.split("-").map(Number);
  const shift = (by: number) => { const d = new Date(Date.UTC(y, m - 1 + by, 1)); setMonth(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`); };
  const blanks = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells = [...Array<null>(blanks).fill(null), ...Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => i + 1)];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) => Array.from({ length: 7 }, (_, d) => cells[w * 7 + d] ?? null));
  const label = MONTH.format(new Date(Date.UTC(y, m - 1, 1)));
  const tab = (v: "calendar" | "list", text: string) => (
    <button type="button" aria-pressed={view === v} onClick={() => setView(v)}
      className={`inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold transition-colors ${view === v ? "border-glow bg-glow text-forest" : "border-line-strong text-muted hover:text-ink"}`}>{text}</button>
  );
  const nav = "inline-flex size-11 items-center justify-center rounded-full border border-line-strong hover:border-brand-text";
  return (
    <>
      <div className="mb-6 flex gap-2">{tab("calendar", "Calendar")}{tab("list", "List")}</div>
      {view === "list" ? <Catalog items={items} all="Upcoming events" /> : (
        <>
          <h2 className="sr-only">Upcoming events</h2>
          <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="light-surface rounded-[var(--radius-lg)] p-4 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <button type="button" onClick={() => shift(-1)} className={nav}><span aria-hidden>{"<"}</span><span className="sr-only">Previous month</span></button>
                <p aria-live="polite" className="display text-xl sm:text-2xl">{label}</p>
                <button type="button" onClick={() => shift(1)} className={nav}><span aria-hidden>{">"}</span><span className="sr-only">Next month</span></button>
              </div>
              <table className="mt-4 w-full table-fixed border-separate border-spacing-1">
                <caption className="sr-only">Events in {label}</caption>
                <thead><tr>{DAYS.map((d) => <th key={d} scope="col" className="pb-1 text-[11px] font-semibold text-muted sm:text-xs">{d}</th>)}</tr></thead>
                <tbody>
                  {weeks.map((week, w) => (
                    <tr key={w}>
                      {week.map((day, i) => {
                        const date = day ? `${month}-${pad(day)}` : "";
                        const on = day ? dated.filter((e) => e.day === date) : [];
                        const base = "flex aspect-square items-center justify-center rounded-[var(--radius-sm)] text-sm font-semibold sm:rounded-[var(--radius)]";
                        return (
                          <td key={i} className="p-0">
                            {!day ? null : on.length > 1
                              ? <button type="button" aria-expanded={picked === date} aria-controls="calendar-day-events" onClick={() => setPicked(picked === date ? "" : date)} className={`${base} w-full bg-brand text-white ${picked === date ? "outline outline-2 outline-offset-1 outline-brand" : ""}`}>{day}<span className="sr-only">: {on.length} events</span></button>
                              : on.length
                              ? <Link href={`/events/${on[0].slug}`} title={on[0].title} className={`${base} bg-brand text-white`}>{day}<span className="sr-only">: {on[0].title}</span></Link>
                              : <span className={`${base} bg-wash ${date === today ? "outline outline-2 outline-brand" : ""}`}>{day}</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div id="calendar-day-events" aria-live="polite">
                {pickedEvents.length > 0 && (
                  <>
                    <p className="mt-4 text-sm font-semibold text-muted">{Number(picked.slice(8))} {label}</p>
                    <ul className="mt-2 space-y-2">
                      {pickedEvents.map((e) => (
                        <li key={e.slug}><Link href={`/events/${e.slug}`} className="flex min-h-11 items-center rounded-[var(--radius)] bg-wash px-4 py-2 text-[15px] font-semibold underline-offset-4 hover:underline">{e.title}</Link></li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
            <ul className="grid gap-4">
              {items.slice(0, 4).map((i) => <li key={i.id}><ItemTile item={i} size="row" /></li>)}
              {items.length > 4 && <li className={`${tileClass} p-5 text-sm text-muted`}>Switch to List to see all {items.length} events.</li>}
            </ul>
          </div>
        </>
      )}
    </>
  );
}
