import Link from "next/link";
import type { ReactNode } from "react";
import { TrackedLink } from "./TrackedLink";
import { InView } from "./InView";
import type { AnalyticsEvent } from "@/lib/analytics";

type Variant = "primary" | "secondary";
/**
 * Button hierarchy: ONE primary (filled green) per view, secondary is a quiet tinted fill with no visible outline.
 * Keeping the outline off secondary is what stops a row of buttons reading as a row of equals.
 */
const base =
  "ctl inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-transparent px-[23px] py-[11px] text-ui font-semibold transition-[background-color,color,transform,box-shadow] duration-200 hover:-translate-y-px active:translate-y-0 disabled:pointer-events-none disabled:opacity-50";
export const buttonClass = (variant: Variant = "primary") =>
  `${base} ${
    variant === "primary"
      ? "bg-glow text-forest shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-glow-hi"
      : "bg-tint text-ink hover:bg-tint-hover"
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
export const fieldClass = "mt-1.5 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-error";
export const labelClass = "block text-sm font-semibold";

/** The quiet small tag every chip, label and pill shares: a faint fill, no outline, so metadata never competes with titles. */
export const chipBase = "ctl inline-flex min-h-7 items-center border border-transparent bg-tint px-[11px] text-xs font-semibold text-muted";

export const chipPill = `${chipBase} rounded-full`;

/** A checkbox chip: a <label> wrapping a visually hidden input. `pill` for inline lists, `tile` for a roomier grid. */
export const chipToggleClass = (shape: "pill" | "tile" = "pill") =>
  `cursor-pointer text-sm font-semibold has-checked:border-transparent has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-glow ${
    shape === "pill" ? "inline-flex min-h-11 items-center rounded-full border border-line-strong px-4" : "flex min-h-14 items-center justify-center rounded-[var(--radius)] border border-line bg-paper p-2 transition-colors"}`;

/** theme: "light" is the default black scope, "white" is the light scope. */
export function Section({
  id, theme = "light", children, className = "", labelledBy,
}: { id?: string; theme?: "light" | "white"; children: ReactNode; className?: string; labelledBy?: string }) {
  const bg = theme === "white" ? "light-surface" : "bg-paper text-ink on-dark";
  return (
    <section id={id} aria-labelledby={labelledBy} className={`${bg} section-y ${className}`}>
      <div className="container-x">{children}</div>
    </section>
  );
}

export function SectionHeader({
  id, title, lead, as: H = "h2", className = "mb-[var(--header-gap)]",
}: { id?: string; title: string; lead?: string; as?: "h1" | "h2"; className?: string }) {
  const size = H === "h1" ? "display text-h1" : "display text-h2";
  const heading = H === "h1"
    ? <H id={id} className={size}>{title}</H>
    : <H id={id} className={size}><span className="mask"><span>{title}</span></span></H>;
  const body = (
    <>
      {heading}
      {lead && <p className="reveal mt-3 max-w-2xl text-lead text-muted sm:mt-4" style={{ ["--d" as string]: ".15s" }}>{lead}</p>}
    </>
  );
  return (
    <header className={`max-w-3xl ${className}`}>
      {H === "h1" ? body : <InView threshold={0.3}>{body}</InView>}
    </header>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-full bg-brand-text/10 px-2.5 py-0.5 text-xs font-semibold text-brand-text">{children}</span>;
}

/** Top of every inner page: black, one h1, optional actions. Followed by a PixelEdge when the next section is white. `compact` is for listings, where the cards follow straight on. */
export function PageHero({ title, lead, children, footer, compact }: { title: string; lead?: string; children?: ReactNode; footer?: ReactNode; compact?: boolean }) {
  return (
    <div className="hero bg-paper text-ink on-dark">
      <div className={`container-x pt-8 sm:pt-14 ${compact ? "pb-6 sm:pb-8" : "pb-12 sm:pb-16"}`}>
        <SectionHeader as="h1" title={title} lead={lead} className={children ? "mb-6 sm:mb-8" : "mb-0"} />
        {children && <div className="flex flex-wrap gap-3">{children}</div>}
        {footer && <div className="mt-8 sm:mt-10">{footer}</div>}
      </div>
    </div>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="container-x pt-4 text-sm text-muted sm:pt-6">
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
  return <span className={`${chipBase} rounded-[var(--radius-sm)]`}>{children}</span>;
}
