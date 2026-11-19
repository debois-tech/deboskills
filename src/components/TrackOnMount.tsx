"use client";
import { useEffect } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics";

/** Fires one whitelisted analytics event when a page first renders. Renders nothing. */
export function TrackOnMount({ event, programSlug }: { event: AnalyticsEvent; programSlug?: string }) {
  useEffect(() => { track(event, { program_slug: programSlug }); }, [event, programSlug]);
  return null;
}
