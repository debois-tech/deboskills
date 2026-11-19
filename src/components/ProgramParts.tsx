import { BATCH_LABEL, LEVEL_LABEL, MODE_LABEL, type Batch, type Module, type Program } from "@/lib/data/types";
import { formatDate } from "./ProgramCard";
import { Tag } from "./ui";

/** Duration, format, level, next start and fee, straight from the data. Missing values are omitted, except the fee, which says it is not published. */
export function ProgramSnapshot({ program: p }: { program: Program }) {
  const next = p.batches.find((b) => b.status === "enrolling" || b.status === "upcoming");
  const rows: [string, string][] = [
    ["Duration", p.duration],
    ["Format", p.mode ? MODE_LABEL[p.mode] : ""],
    ["Level", p.level ? LEVEL_LABEL[p.level] : ""],
    ["Next start", next ? (next.startDate ? formatDate(next.startDate) : "To be announced") : ""],
    ["Fee", p.feeText || "Not published yet"],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3 lg:grid-cols-5">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k}>
          <dt className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{k}</dt>
          <dd className="mt-1 text-lg font-semibold">{v}</dd>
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
                  <h4 className="text-sm font-semibold text-muted">Topics</h4>
                  <ul className="mt-2 space-y-1.5">
                    {m.topics.map((t) => <li key={t} className="flex gap-3"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 bg-brand-logo" />{t}</li>)}
                  </ul>
                </div>
              )}
              <div className="space-y-4">
                {m.tools.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted">Tools</h4>
                    <ul className="mt-2 flex flex-wrap gap-2">{m.tools.map((t) => <li key={t}><Tag>{t}</Tag></li>)}</ul>
                  </div>
                )}
                {m.deliverable && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted">You produce</h4>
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

/** Upcoming batches as cards (no horizontal-scroll table, so it reads the same order on a phone). */
export function BatchList({ batches }: { batches: Batch[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {batches.map((b, i) => (
        <li key={i} className="rounded-[var(--radius)] border border-line bg-wash p-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-brand-text">{BATCH_LABEL[b.status]}</p>
          <p className="display mt-3 text-2xl sm:text-3xl">{b.startDate ? formatDate(b.startDate) : "Date to be announced"}</p>
          <p className="mt-3 text-muted">{[b.mode && MODE_LABEL[b.mode], b.feeText].filter(Boolean).join("  /  ") || "Details on request"}</p>
        </li>
      ))}
    </ul>
  );
}
