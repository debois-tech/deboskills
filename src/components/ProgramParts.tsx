import { GuestOnly } from "./bento/Actions";
import { BATCH_LABEL, LEVEL_LABEL, MODE_LABEL, batchIsOpen, nextBatch, type Batch, type Module, type Program } from "@/lib/data/types";
import { formatDate, formatInr, priceOf } from "@/lib/format";
import { programPrice } from "@/lib/student/items";
import { Tag } from "./ui";

/** Duration, format, level, next start and fee, straight from the data. Missing values are omitted, except the fee, which reads the same as the buy bar. */
export function ProgramSnapshot({ program: p }: { program: Program }) {
  const next = nextBatch(p.batches);
  const price = p.isPaid ? priceOf(p) : null;
  const rows: [string, string][] = [
    ["Duration", p.duration],
    ["Format", p.mode ? MODE_LABEL[p.mode] : ""],
    ["Level", p.level ? LEVEL_LABEL[p.level] : ""],
    ["Next start", next ? (next.startDate ? formatDate(next.startDate) : "To be announced") : ""],
    ["Fee", p.talkToUs ? "" : programPrice(p)],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3 lg:grid-cols-5">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k}>
          <dt className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{k}</dt>
          <dd className="mt-1 text-lg font-semibold">{v}{k === "Fee" && price?.list && <span className="ml-2 text-base font-normal text-muted line-through"><span className="sr-only">Was </span>{price.list}</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Module-by-module curriculum on native <details>: no client JS, keyboard and screen-reader friendly. */
export function CurriculumAccordion({ modules }: { modules: Module[] }) {
  return (
    <ol className="divide-y divide-line rounded-[var(--radius)] border border-line bg-wash">
      {modules.map((m, i) => (
        <li key={`${m.title}-${i}`}>
          <details className="group p-5 sm:p-6" open={i === 0}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
              <span className="font-mono text-sm font-semibold text-brand-text">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 text-lg font-bold sm:text-xl">{m.title}</span>
              <span aria-hidden className="font-mono text-xl text-brand-text transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="mt-4 grid gap-6 pl-0 sm:pl-12 md:grid-cols-[1.4fr_1fr]">
              {m.topics.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-muted">Topics</h3>
                  <ul className="mt-2 space-y-1.5">
                    {m.topics.map((t) => <li key={t} className="flex gap-3"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 bg-brand-logo" />{t}</li>)}
                  </ul>
                </div>
              )}
              <div className="space-y-4">
                {m.tools.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-muted">Tools</h3>
                    <ul className="mt-2 flex flex-wrap gap-2">{m.tools.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>
                  </div>
                )}
                {m.deliverable && (
                  <div>
                    <h3 className="text-sm font-semibold text-muted">You produce</h3>
                    <p className="mt-2">{m.deliverable}</p>
                  </div>
                )}
              </div>
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}

const statusPill = "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold";
const openPill = "border-brand-text/40 bg-brand-text/10 text-brand-text";

/** Batches as cards (no horizontal-scroll table, so it reads the same order on a phone). The batch fee replaces the program fee when set. */
export function BatchList({ batches, applyHref, hideFee = false }: { batches: Batch[]; applyHref: string; hideFee?: boolean }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {batches.map((b) => {
        const open = batchIsOpen(b);
        const lines = [
          b.schedule,
          b.mode && MODE_LABEL[b.mode],
          b.endDate && `Ends ${formatDate(b.endDate)}`,
          b.seatsAvailable != null && `${b.seatsAvailable} ${b.seatsAvailable === 1 ? "seat" : "seats"} available`,
          b.registrationDeadline && `Register by ${formatDate(b.registrationDeadline)}`,
          !hideFee && b.feeOverride != null && `Fee for this batch: ${formatInr(b.feeOverride)}`,
        ].filter(Boolean) as string[];
        return (
          <li key={b.id} className="rounded-[var(--radius)] border border-line bg-wash p-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-brand-text">{BATCH_LABEL[b.status]}{b.code ? `, ${b.code}` : ""}</p>
            <p className="display mt-3 text-2xl sm:text-3xl">{b.startDate ? formatDate(b.startDate) : "Date to be announced"}</p>
            {lines.length > 0 && <ul className="mt-3 space-y-1 text-muted">{lines.map((l) => <li key={l}>{l}</li>)}</ul>}
            <div className="mt-4">
              {open
                ? <GuestOnly otherwise={<span className={`${statusPill} ${openPill}`}><span aria-hidden className="size-2 rounded-full bg-current" />Registration is open</span>}>
                    <a href={applyHref} className={`${statusPill} ${openPill} min-h-11 !px-4 transition-colors hover:bg-brand-text/20`}><span aria-hidden className="size-2 rounded-full bg-current" />Registration is open. Apply now</a>
                  </GuestOnly>
                : <span className={`${statusPill} border-line-strong text-muted`}><span aria-hidden className="size-2 rounded-full bg-current" />Registration is closed</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
