import Image from "next/image";
import { HOME_DEFAULTS } from "@/content/pages";
import { mediaUrl } from "@/lib/admin/media";
import type { Cta } from "@/lib/home-sections";
import { ButtonLink } from "./ui";
import { LearningPath } from "./LearningPath";

type HeroProps = { title: string; lead: string; primary: Cta; secondary: Cta; imagePath?: string };

/** Which analytics event a button counts as, from where it points (the closing CTA and the hero share this). */
export const ctaEvent = (href: string) => (href.startsWith("/apply") ? "click_apply_now" : href.startsWith("/contact") ? "click_enquire_now" : undefined);

/**
 * Home hero: black, left-aligned, one h1, one lead, two actions, and the learning-path diagram (or a banner image from the media library when the
 * admin chose one). A div, not a section, so it always renders (sections below it may be skipped by content-visibility). Entrances are
 * transform-only so text paints immediately. Props default to the typed copy so the hero never renders empty.
 */
export function Hero({ title = HOME_DEFAULTS.hero.title, lead = HOME_DEFAULTS.hero.lead, primary = HOME_DEFAULTS.hero.primary, secondary = HOME_DEFAULTS.hero.secondary, imagePath = "" }: Partial<HeroProps>) {
  const banner = mediaUrl(imagePath);
  return (
    <div className="hero relative isolate overflow-hidden bg-paper text-ink on-dark">
      <div aria-hidden className="hero-horizon" />
      <div className="container-x grid min-h-[min(calc(100svh-var(--header-h)),44rem)] items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <h1 className="hero-in display text-[clamp(2.4rem,6.4vw,5rem)]" style={{ ["--d" as string]: ".05s" }}>{title}</h1>
          <p className="hero-in mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl" style={{ ["--d" as string]: ".12s" }}>{lead}</p>
          <div className="hero-in mt-9 flex flex-wrap gap-3" style={{ ["--d" as string]: ".2s" }}>
            <ButtonLink href={primary.href} event={ctaEvent(primary.href)} eventProps={{ cta_id: "hero" }}>{primary.label}</ButtonLink>
            <ButtonLink href={secondary.href} variant="secondary" event={ctaEvent(secondary.href)} eventProps={{ cta_id: "hero" }}>{secondary.label}</ButtonLink>
          </div>
        </div>
        <div className="hero-in mx-auto w-full max-w-[460px] lg:max-w-none" style={{ ["--d" as string]: ".18s" }}>
          {banner
            ? <Image src={banner} alt="" width={900} height={675} priority sizes="(min-width:1024px) 520px, 92vw" className="aspect-[4/3] w-full rounded-[var(--radius)] object-cover" />
            : <LearningPath />}
        </div>
      </div>
    </div>
  );
}
