import { InView } from "./InView";

/**
 * The methodology as a path: each step hangs from a rail with a pixel at its start, and the rail draws in as the block scrolls into view.
 * Horizontal on desktop, stacked on phones. Step names are verbs, so no step numbers are needed. Three, four or five steps fit one row.
 */
export function StepRail({ steps }: { steps: readonly { name: string; body: string }[] }) {
  return (
    <InView threshold={0.2}>
      <ol className={`grid gap-10 md:gap-6 ${steps.length >= 5 ? "md:grid-cols-5" : steps.length === 3 ? "md:grid-cols-3" : "md:grid-cols-4"}`}>
        {steps.map((s, i) => (
          <li key={s.name} className="relative pt-8">
            <span aria-hidden className="grow absolute inset-x-0 top-[5px] h-0.5 bg-line-strong" style={{ ["--d" as string]: `${i * 0.25}s` }} />
            <span aria-hidden className="reveal absolute left-0 top-0 size-3 bg-glow" style={{ ["--d" as string]: `${i * 0.25}s` }} />
            <h3 className="reveal display text-3xl sm:text-4xl" style={{ ["--d" as string]: `${i * 0.25 + 0.1}s` }}>{s.name}</h3>
            <p className="reveal mt-3 max-w-xs text-[15px] leading-relaxed text-muted" style={{ ["--d" as string]: `${i * 0.25 + 0.2}s` }}>{s.body}</p>
          </li>
        ))}
      </ol>
    </InView>
  );
}
