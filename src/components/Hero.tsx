import { HOME } from "@/content/pages";
import { ButtonLink } from "./ui";
import { LearningPath } from "./LearningPath";
import { APPLY_CTA } from "@/content/site";

/**
 * Home hero: black, left-aligned, one h1, one lead, two actions, and the learning-path diagram. A div, not a section, so it always
 * renders (sections below it may be skipped by content-visibility). Entrances are transform-only so text paints immediately.
 */
export function Hero() {
  const h = HOME.hero;
  return (
    <div className="hero relative isolate overflow-hidden bg-paper text-ink on-dark">
      <div aria-hidden className="hero-horizon" />
      <div className="container-x grid min-h-[min(calc(100svh-var(--header-h)),44rem)] items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <h1 className="hero-in display text-[clamp(2.4rem,6.4vw,5rem)]" style={{ ["--d" as string]: ".05s" }}>{h.title}</h1>
          <p className="hero-in mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl" style={{ ["--d" as string]: ".12s" }}>{h.lead}</p>
          <div className="hero-in mt-9 flex flex-wrap gap-3" style={{ ["--d" as string]: ".2s" }}>
            <ButtonLink href={h.primary.href}>{h.primary.label}</ButtonLink>
            <ButtonLink href={APPLY_CTA.href} variant="secondary" event="click_apply_now" eventProps={{ cta_id: "hero" }}>{APPLY_CTA.label}</ButtonLink>
          </div>
        </div>
        <div className="hero-in mx-auto w-full max-w-[460px] lg:max-w-none" style={{ ["--d" as string]: ".18s" }}>
          <LearningPath />
        </div>
      </div>
    </div>
  );
}
