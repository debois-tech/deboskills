import type { ReactNode } from "react";
import { tileClass } from "./bento/Tiles";

/** The closing call to action every listing and detail page ends on: one tile, words on the left, the buttons on the right (stacked on a phone). */
export function CtaBand({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <div className={`${tileClass} flex flex-col gap-6 p-6 sm:p-10 md:flex-row md:items-center md:justify-between md:gap-10`}>
      <div className="max-w-xl">
        <h2 id={id} className="display text-h2">{title}</h2>
        <p className="mt-3 text-lead text-muted">{lead}</p>
      </div>
      <div className="flex flex-wrap gap-3 md:shrink-0">{children}</div>
    </div>
  );
}
