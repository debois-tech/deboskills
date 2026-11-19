import { SAMPLE } from "@/lib/data/mode";

/** Dev only (SAMPLE_DATA=1): makes it impossible to mistake placeholder programs for real ones. Renders nothing otherwise. */
export function SampleBanner() {
  if (!SAMPLE) return null;
  return <p role="note" className="bg-glow px-4 py-1.5 text-center text-sm font-semibold text-forest">Sample data mode: the programs on this site are placeholders, not real offerings.</p>;
}
