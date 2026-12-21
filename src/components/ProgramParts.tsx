import { GuestOnly } from "./bento/Actions";
import { BATCH_LABEL, LEVEL_LABEL, MODE_LABEL, batchIsOpen, nextBatch, type Batch, type Module, type Program } from "@/lib/data/types";
import { formatDate, formatInr, priceOf } from "@/lib/format";
import { programPrice } from "@/lib/student/items";
import { Icon, type IconName } from "./icons";
import { buttonClass, Tag } from "./ui";
import { quietClass } from "./bento/Tiles";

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
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-[var(--radius-lg)] border border-line-soft bg-wash p-5 sm:grid-cols-3 sm:p-6 lg:grid-cols-5">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs font-semibold text-muted">{k}</dt>
          <dd className="mt-1 text-base font-semibold">{v}{k === "Fee" && price?.list && <span className="ml-2 text-sm font-normal text-muted line-through"><span className="sr-only">Was </span>{price.list}</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Module-by-module curriculum on native <details>: no client JS, keyboard and screen-reader friendly. */
export function CurriculumAccordion({ modules }: { modules: Module[] }) {
  return (
    <ol className="divide-y divide-line-soft border-y border-line-soft">
      {modules.map((m, i) => (
        <li key={`${m.title}-${i}`}>
          <details className="group py-2" open={i === 0}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
              <span className="font-mono text-sm font-semibold text-brand-text">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 text-h4 font-semibold">{m.title}</span>
              <span aria-hidden className="font-mono text-xl text-brand-text transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="grid gap-6 pb-3 pt-3 sm:pl-9 md:grid-cols-[1.4fr_1fr]">
              {m.topics.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-muted">Topics</h3>
                  <ul className="mt-2 space-y-1.5 text-ui">
                    {m.topics.map((t) => <li key={t} className="flex gap-3"><span aria-hidden className="mt-2 size-1.5 shrink-0 bg-brand-logo" />{t}</li>)}
                  </ul>
                </div>
              )}
              <div className="space-y-4">
                {m.tools.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-muted">Tools</h3>
                    <ul className="mt-2 flex flex-wrap gap-2">{m.tools.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>
                  </div>
                )}
                {m.deliverable && (
                  <div>
                    <h3 className="text-xs font-semibold text-muted">You produce</h3>
                    <p className="mt-2 text-ui">{m.deliverable}</p>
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

const statusPill = "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold";
const openPill = "bg-brand-text/10 text-brand-text";
const dot = <span aria-hidden className="size-2 shrink-0 rounded-full bg-current" />;

/** Batches as cards (no horizontal-scroll table, so it reads the same order on a phone): a status line, the start date, then a labelled grid of the details. The batch fee replaces the program fee when set. */
export function BatchList({ batches, applyHref, hideFee = false }: { batches: Batch[]; applyHref: string; hideFee?: boolean }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {batches.map((b) => {
        const open = batchIsOpen(b);
        const facts: [IconName, string, string | null | undefined][] = [
          ["clock", "Schedule", b.schedule],
          ["place", "Format", b.mode && MODE_LABEL[b.mode]],
          ["calendar", "Ends", b.endDate && formatDate(b.endDate)],
          ["seats", "Seats", b.seatsAvailable != null ? `${b.seatsAvailable} available` : null],
          ["deadline", "Register by", b.registrationDeadline && formatDate(b.registrationDeadline)],
          ["fee", "Batch fee", !hideFee && b.feeOverride != null ? formatInr(b.feeOverride) : null],
        ];
        const shown = facts.filter(([, , v]) => v);
        return (
          <li key={b.id} className={`${quietClass} flex flex-col p-5 sm:p-6`}>
            <p className="text-xs font-semibold text-brand-text">{BATCH_LABEL[b.status]}{b.code ? <span className="text-muted">{`, ${b.code}`}</span> : null}</p>
            <p className="display mt-2 text-h3">{b.startDate ? formatDate(b.startDate) : "Date to be announced"}</p>
            {shown.length > 0 && (
              <dl className="mt-4 grid gap-x-4 gap-y-3 border-t border-line-soft pt-4 min-[400px]:grid-cols-2">
                {shown.map(([icon, k, v]) => (
                  <div key={k} className={k === "Schedule" ? "min-[400px]:col-span-2" : ""}>
                    <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Icon name={icon} />{k}</dt>
                    <dd className="mt-0.5 text-ui font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-auto pt-5">
              {open
                ? <GuestOnly otherwise={<span className={`${statusPill} ${openPill}`}>{dot}Registration is open</span>}>
                    <a href={applyHref} className={`${buttonClass("secondary")} w-full`}>{dot}Registration is open. Apply now</a>
                  </GuestOnly>
                : <span className={`${statusPill} bg-tint text-muted`}>{dot}Registration is closed</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
