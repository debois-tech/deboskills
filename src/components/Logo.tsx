import Image from "next/image";
import { SITE } from "@/content/site";

/**
 * PLACEHOLDER lockup until the official DeboSkills logo files are supplied: a three-step pixel mark (the learning path in miniature)
 * and the wordmark in Manrope. Replace the body of this component with the official files; callers do not change.
 * `src` is the logo from the media library (Settings in the admin); when it is set the image replaces the pixel mark and wordmark, and the
 * "by DeboisTech" endorsement stays. The header passes glass colours through CSS variables.
 */
export function Logo({ className = "", src = "" }: { className?: string; src?: string }) {
  if (src) return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image src={src} alt={SITE.name} width={160} height={32} className="h-8 w-auto max-w-[9rem] object-contain" />
      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] opacity-70">by {SITE.parent.name}</span>
    </span>
  );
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
