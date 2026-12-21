import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="hero bg-paper text-ink on-dark">
      {/* The export above covers the server HTML. On hydration the catch-all page puts the default title back, so it is set here too. */}
      <title>Page not found | DeboSkills</title>
      <div className="container-x flex min-h-[70svh] flex-col items-start justify-center py-16">
        <h1 className="display text-h1">That page is not here.</h1>
        <p className="mt-4 max-w-xl text-lead text-muted">The link may be old, or the program may no longer be published. These pages will get you back on track.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/programs">Browse programs</ButtonLink>
          <ButtonLink href="/" variant="secondary">Back to home</ButtonLink>
        </div>
      </div>
    </div>
  );
}
