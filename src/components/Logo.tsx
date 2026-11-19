import { SITE } from "@/content/site";

/**
 * PLACEHOLDER lockup until the official DeboSkills logo files are supplied: a three-step pixel mark (the learning path in miniature)
 * and the wordmark in Manrope. Replace the body of this component with the official files; callers do not change.
 * `tone` follows the surface it sits on: the header passes glass colours through CSS variables instead.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg aria-hidden width="22" height="22" viewBox="0 0 22 22" shapeRendering="crispEdges" className="shrink-0">
        <rect x="0" y="14" width="6" height="8" fill="var(--g-accent, var(--brand-logo))" />
        <rect x="8" y="7" width="6" height="15" fill="var(--g-accent, var(--brand-logo))" />
        <rect x="16" y="0" width="6" height="22" fill="var(--g-accent, var(--brand-logo))" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-extrabold tracking-[-0.03em]">{SITE.name}</span>
        <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] opacity-70">by {SITE.parent.name}</span>
      </span>
    </span>
  );
}
