import Link from "next/link";
import type { ReactNode } from "react";
import { TrackedLink } from "./TrackedLink";
import { InView } from "./InView";
import type { AnalyticsEvent } from "@/lib/analytics";

type Variant = "primary" | "secondary" | "ghost";
const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold tracking-[-0.01em] transition-[background-color,border-color,color,transform,box-shadow] duration-200 hover:-translate-y-px active:translate-y-0 disabled:pointer-events-none disabled:opacity-50";
export const buttonClass = (variant: Variant = "primary") =>
  `${base} ${
    variant === "primary"
      ? "bg-glow text-forest shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_8px_30px_-10px_rgba(74,174,94,0.6)] hover:bg-glow-hi"
      : variant === "secondary"
        ? "border border-line-strong text-ink hover:border-brand-text hover:text-brand-text"
        : "text-brand-text hover:text-ink"
  }`;

export function ButtonLink({
  href, children, variant = "primary", event, eventProps, className = "",
}: {
  href: string; children: ReactNode; variant?: Variant; className?: string;
  event?: AnalyticsEvent; eventProps?: Record<string, string>;
}) {
  return (
    <TrackedLink href={href} className={`${buttonClass(variant)} max-sm:w-full ${className}`} event={event} eventProps={{ destination: href, ...eventProps }}>
      {children}
    </TrackedLink>
  );
}

/** Text input and its label, shared by the public forms. */
export const fieldClass = "mt-1 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-error";
export const labelClass = "block text-sm font-semibold";

/** A checkbox chip: a <label> wrapping a visually hidden input. `pill` for inline lists, `tile` for a roomier grid. */
export const chipToggleClass = (shape: "pill" | "tile" = "pill") =>
  `cursor-pointer text-sm font-semibold has-checked:border-transparent has-checked:bg-glow has-checked:text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-glow ${
    shape === "pill" ? "inline-flex min-h-11 items-center rounded-full border border-line-strong px-4" : "flex min-h-14 items-center justify-center rounded-[var(--radius)] border border-line bg-paper p-2 transition-colors"}`;

/** theme: "light" is the default black scope, "white" is the light scope. */
export function Section({
  id, theme = "light", children, className = "", labelledBy,
}: { id?: string; theme?: "light" | "white"; children: ReactNode; className?: string; labelledBy?: string }) {
  const bg = theme === "white" ? "light-surface" : "bg-paper text-ink on-dark";
  return (
    <section id={id} aria-labelledby={labelledBy} className={`${bg} py-14 sm:py-28 ${className}`}>
      <div className="container-x">{children}</div>
    </section>
  );
}

export function SectionHeader({
  id, title, lead, as: H = "h2",
}: { id?: string; title: string; lead?: string; as?: "h1" | "h2" }) {
  const size = "display text-4xl sm:text-6xl lg:text-7xl";
  const heading = H === "h1"
    ? <H id={id} className={size}>{title}</H>
    : <H id={id} className={size}><span className="mask"><span>{title}</span></span></H>;
  const body = (
    <>
      {heading}
      {lead && <p className="reveal mt-4 max-w-2xl text-lg leading-relaxed text-muted sm:mt-6 sm:text-xl" style={{ ["--d" as string]: ".15s" }}>{lead}</p>}
    </>
  );
  return (
    <header className="mb-8 max-w-4xl sm:mb-16">
      {H === "h1" ? body : <InView threshold={0.3}>{body}</InView>}
    </header>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-brand-text/40 px-2.5 py-0.5 font-mono text-xs font-medium text-brand-text">{children}</span>;
}

/** Top of every inner page: black, one h1, optional actions. Followed by a PixelEdge when the next section is white. `compact` is for listings, where the cards follow straight on. */
export function PageHero({ title, lead, children, footer, compact }: { title: string; lead?: string; children?: ReactNode; footer?: ReactNode; compact?: boolean }) {
  return (
    <div className="hero bg-paper text-ink on-dark">
      <div className={`container-x pt-10 sm:pt-24 ${compact ? "pb-6 sm:pb-10 [&>header]:mb-10 sm:[&>header]:mb-12" : "pb-12 sm:pb-24"}`}>
        <SectionHeader as="h1" title={title} lead={lead} />
        {children && <div className="-mt-6 flex flex-wrap gap-3">{children}</div>}
        {footer && <div className="mt-10 sm:mt-14">{footer}</div>}
      </div>
    </div>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="container-x pt-6 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-2">
            {it.href ? <Link href={it.href} className="underline-offset-4 hover:underline">{it.label}</Link> : <span aria-current="page">{it.label}</span>}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Small mono tag. Always text, never colour alone. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex min-h-7 items-center rounded-[var(--radius-sm)] border border-line-strong px-2 font-mono text-xs font-semibold uppercase tracking-[0.06em] text-muted">{children}</span>;
}
