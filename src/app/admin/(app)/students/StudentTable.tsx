"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { EmptyState, TableWrap, adminButtonQuiet, adminField, adminLabel, td, th } from "@/components/admin/ui";
import { cityOnly, fold, searcher, searchIndex, type StudentRow } from "@/lib/admin/student-search";

const SORTS = [
  ["joined:-1", "Newest first"], ["joined:1", "Oldest first"], ["name:1", "Name A–Z"], ["name:-1", "Name Z–A"], ["email:1", "Email A–Z"], ["email:-1", "Email Z–A"],
  ["city:1", "City A–Z"], ["city:-1", "City Z–A"], ["access:-1", "Most access"], ["access:1", "Least access"],
];
const cell = `${td} !py-2.5 !align-middle`;
const action = `${adminButtonQuiet} whitespace-nowrap !px-3`;
const head = `${th} sticky top-0 z-[1] bg-wash !py-1 shadow-[inset_0_-1px_0_var(--line)]`;

/** One entry per value whatever its capitals or accents, A–Z. */
const unique = (values: string[]) => [...new Map(values.filter(Boolean).map((v) => [fold(v), v])).values()].sort((a, b) => a.localeCompare(b));

// Survives a visit to a profile and back; a reload starts clean. Only ever written in the browser.
let kept = { query: "", city: "", interest: "", item: "", status: "", sort: "joined:-1" };

export function StudentTable({ students }: { students: StudentRow[] }) {
  const [query, setQuery] = useState(kept.query);
  const [city, setCity] = useState(kept.city);
  const [interest, setInterest] = useState(kept.interest);
  const [item, setItem] = useState(kept.item);
  const [status, setStatus] = useState(kept.status);
  const [sort, setSort] = useState(kept.sort);
  useEffect(() => { kept = { query, city, interest, item, status, sort }; }, [query, city, interest, item, status, sort]);
  const q = useDeferredValue(query);
  const router = useRouter();
  // The whole row opens the profile. The name is a real link, for keyboard and new-tab use.
  const open = (e: React.MouseEvent, id: string) => {
    if ((e.target as Element).closest("a, button, [popover]") || window.getSelection()?.toString()) return;
    if (e.ctrlKey || e.metaKey) window.open(`/admin/students/${id}`, "_blank", "noopener");
    else router.push(`/admin/students/${id}`);
  };

  const indexed = useMemo(() => students.map((s, order) => ({ ...s, order, town: cityOnly(s.city), index: searchIndex(s) })), [students]); // students arrive newest first
  const options = useMemo(() => ({
    city: unique(indexed.map((s) => s.town)),
    interest: unique(students.flatMap((s) => s.interests)),
    item: unique(students.flatMap((s) => s.access)),
  }), [indexed, students]);

  const rows = useMemo(() => {
    const match = searcher(q);
    const [key, dir] = sort.split(":");
    const text = (s: (typeof indexed)[number]) => (key === "name" ? s.name : key === "email" ? s.email : s.town);
    return indexed
      .filter((s) => (!city || fold(s.town) === fold(city)) && (!interest || s.interests.includes(interest)) && (!item || s.access.includes(item))
        && (!status || (status === "yes") === s.access.length > 0) && match(s.index))
      .sort((a, b) => {
        if (key === "joined") return Number(dir) * (b.order - a.order);
        if (key === "access") return Number(dir) * (a.access.length - b.access.length) || a.order - b.order;
        const x = text(a), y = text(b);
        if (!x || !y) return Number(!x) - Number(!y) || a.order - b.order; // blanks last, both directions
        return Number(dir) * x.localeCompare(y) || a.order - b.order;
      });
  }, [indexed, q, city, interest, item, status, sort]);

  const filtered = Boolean(query || city || interest || item || status);
  const clear = () => { setQuery(""); setCity(""); setInterest(""); setItem(""); setStatus(""); };

  const select = (label: string, value: string, set: (v: string) => void, any: string, list: string[]) => (
    <label className={`${adminLabel} min-w-0 flex-[1_1_10rem]`}>{label}
      <select value={value} onChange={(e) => set(e.target.value)} className={`${adminField} font-normal`}>
        <option value="">{any}</option>
        {list.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
    </label>
  );
  const sortable = (key: string, label: string) => {
    const dir = sort === `${key}:1` ? "ascending" : sort === `${key}:-1` ? "descending" : undefined;
    return (
      <th scope="col" aria-sort={dir} className={head}>
        <button type="button" onClick={() => setSort(dir === "ascending" ? `${key}:-1` : `${key}:1`)} className="inline-flex min-h-11 min-w-11 items-center gap-1 uppercase tracking-[inherit] hover:text-ink">
          {label}<span aria-hidden>{dir === "ascending" ? "↑" : dir === "descending" ? "↓" : "↕"}</span>
        </button>
      </th>
    );
  };

  return (
    <div className="pb-10">
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3">
        <label className={`${adminLabel} min-w-0 flex-[3_1_18rem]`}>Search
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email, phone, city, interest or course" className={`${adminField} font-normal`} />
        </label>
        {select("City", city, setCity, "All cities", options.city)}
        {select("Interest", interest, setInterest, "All interests", options.interest)}
        {select("Has access to", item, setItem, "Any item", options.item)}
        <label className={`${adminLabel} flex-[1_1_9rem]`}>Access status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${adminField} font-normal`}>
            <option value="">Any</option><option value="yes">Has access</option><option value="no">No access</option>
          </select>
        </label>
        <label className={`${adminLabel} flex-[1_1_9rem]`}>Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)} className={`${adminField} font-normal`}>
            {SORTS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </label>
      </form>
      <div className="my-2 flex min-h-11 flex-wrap items-center gap-x-4">
        <p aria-live="polite" className="text-sm text-muted">{filtered ? `${rows.length} of ${students.length}` : rows.length} {students.length === 1 ? "student" : "students"}</p>
        {filtered && <button type="button" onClick={clear} className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4">Clear all</button>}
      </div>

      {rows.length === 0 ? <EmptyState>Nobody matches that search.</EmptyState> : (
        // The wrapper scrolls both ways, which is what lets the header stick.
        <div className="[&>[role=region]]:max-h-[75dvh] [&>[role=region]]:overflow-auto">
          <TableWrap label="Students">
            <table className="w-full min-w-[56rem] text-[15px]">
              <thead>
                <tr>
                  {sortable("name", "Name")}
                  {sortable("email", "Email")}
                  <th scope="col" className={head}>Number</th>
                  {sortable("city", "City")}
                  {sortable("access", "Has access to")}
                  <th scope="col" className={head}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((s) => (
                  <tr key={s.id} onClick={(e) => open(e, s.id)} className="cursor-pointer">
                    <th scope="row" className={`${cell} text-left font-semibold`}>
                      <Link prefetch={false} href={`/admin/students/${s.id}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{s.name || "No name"}{!s.name && <span className="sr-only">, {s.email}</span>}</Link>{!s.active && <span className="ml-2 whitespace-nowrap text-xs text-error">Deactivated</span>}
                    </th>
                    <td className={cell}>
                      {s.email ? <a href={`mailto:${s.email}`} title={s.email} className="flex min-h-11 max-w-[18rem] items-center hover:underline"><span className="truncate">{s.email}</span></a> : "—"}
                    </td>
                    <td className={`${cell} whitespace-nowrap`}>
                      {s.phone ? <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center tabular-nums hover:underline">{s.phone}</a> : "—"}
                    </td>
                    <td className={cell}>{s.town || "—"}</td>
                    <td className={cell}>
                      {s.access.length ? <AccessCount items={s.access} who={s.name || s.email} /> : <span className="inline-flex min-w-11 justify-center tabular-nums text-muted">0</span>}
                    </td>
                    <td className={cell}>
                      {s.email ? (
                        <div className="flex gap-2">
                          <Link prefetch={false} href={`/admin/payments?email=${encodeURIComponent(s.email)}`} className={action}>Give access<span className="sr-only"> to {s.email}</span></Link>
                          <Link prefetch={false} href={`/admin/users?q=${encodeURIComponent(s.email)}`} className={action}>Change role<span className="sr-only"> of {s.email}</span></Link>
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </div>
      )}
    </div>
  );
}

/**
 * The number of things a student can open, with their names in a native popover: mouse hover, keyboard focus or tap shows it,
 * Escape or a tap elsewhere closes it. A popover sits in the top layer, so the table's scroll box cannot clip it.
 */
function AccessCount({ items, who }: { items: string[]; who: string }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const [open, setOpen] = useState(false);

  const place = () => {
    const t = tip.current, b = btn.current?.getBoundingClientRect();
    if (!t || !b) return;
    const above = b.top - t.offsetHeight - 6, below = b.bottom + 6;
    t.style.left = `${Math.max(8, Math.min(b.left, document.documentElement.clientWidth - t.offsetWidth - 8))}px`;
    t.style.top = `${below + t.offsetHeight > window.innerHeight - 8 && above > 8 ? above : below}px`;
  };
  const stay = () => window.clearTimeout(timer.current);
  const show = () => {
    stay();
    if (!tip.current?.matches(":popover-open")) tip.current?.showPopover();
    place();
  };
  const hide = () => tip.current?.hidePopover();
  // The short delay lets the pointer travel from the number onto the list.
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") timer.current = window.setTimeout(() => { if (document.activeElement !== btn.current) hide(); }, 150);
  };
  // The popover is fixed to the screen, so it has to follow its button while anything scrolls.
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => { window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); };
  });

  return (
    <>
      <button ref={btn} type="button" popoverTarget={id} popoverTargetAction="show" aria-describedby={id}
        onClick={show} onFocus={show} onBlur={hide} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(); }} onPointerLeave={leave}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line px-3 font-semibold tabular-nums hover:border-brand-text">
        {items.length}<span className="sr-only"> {items.length === 1 ? "item" : "items"} for {who}</span>
      </button>
      <div ref={tip} id={id} popover="auto" role="tooltip" onToggle={(e) => setOpen(e.newState === "open")} onPointerEnter={stay} onPointerLeave={leave}
        onMouseDown={(e) => e.preventDefault()} // pressing on the list must not take focus from the button, which would close it
        className="fixed inset-auto m-0 max-h-[50dvh] w-max max-w-[min(20rem,calc(100vw-1rem))] overflow-auto rounded-[var(--radius)] border border-line-strong bg-wash px-4 py-2 text-left text-sm font-normal text-ink shadow-xl">
        <ul>{items.map((name, i) => <li key={i} className="py-1">{name}</li>)}</ul>
      </div>
    </>
  );
}
