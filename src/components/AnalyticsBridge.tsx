"use client";
import Script from "next/script";
import { useEffect } from "react";

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };

/**
 * Forwards the facade's whitelisted events to Google Analytics 4. Renders nothing and loads no script unless NEXT_PUBLIC_GA_ID is set.
 * Page views are sent by gtag's own config call. Cookie consent is NOT handled here (open item in docs/plan.md).
 */
export function AnalyticsBridge({ gaId }: { gaId: string }) {
  useEffect(() => {
    if (!gaId) return;
    const onEvent = (e: Event) => {
      const { event, ...props } = (e as CustomEvent).detail as Record<string, unknown> & { event: string };
      (window as GtagWindow).gtag?.("event", event, props);
    };
    window.addEventListener("deboskills:analytics", onEvent);
    return () => window.removeEventListener("deboskills:analytics", onEvent);
  }, [gaId]);

  if (!gaId) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(gaId)});`}</Script>
    </>
  );
}
