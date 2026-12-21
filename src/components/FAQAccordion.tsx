/** Native <details>: keyboard and screen-reader accessible with zero client JS. */
export function FAQAccordion({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="divide-y divide-line-soft border-y border-line-soft">
      {items.map((it) => (
        <details key={it.question} className="group py-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
            {it.question}
            <span aria-hidden className="font-mono text-brand-text transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="max-w-3xl whitespace-pre-line pb-3 pt-1 text-muted">{it.answer}</p>
        </details>
      ))}
    </div>
  );
}
