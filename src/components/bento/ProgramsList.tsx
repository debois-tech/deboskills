"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { QuerySync, useQueryString } from "@/components/QueryString";
import { hasFilters, matchingIds, parseProgramFilters, type ProgramFacet } from "@/lib/program-filters";
import type { TileItem } from "@/lib/student/items";
import { Catalog } from "./Catalog";
import { TileGrid } from "./Tiles";

/** The program list. The page is cached for everyone, so ?category=&tech=&level=&mode=&open=1 is applied here in the browser; until then the full list shows (and matches the server HTML). */
export function ProgramsList({ items, facets, noMatch }: { items: TileItem[]; facets: ProgramFacet[]; noMatch: ReactNode }) {
  const f = parseProgramFilters(new URLSearchParams(useQueryString()));
  let body: ReactNode;
  if (!hasFilters(f)) body = <Catalog items={items} all="All programs" />;
  else {
    const ids = matchingIds(facets, f);
    const shown = items.filter((i) => ids.has(i.id));
    body = !shown.length ? noMatch : (
      <>
        <h2 className="sr-only">Matching programs</h2>
        <div className="mb-6 flex flex-wrap items-center gap-x-6">
          <p role="status" className="text-muted">{shown.length} {shown.length === 1 ? "program" : "programs"} match.</p>
          <Link href="/programs" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Clear filters</Link>
        </div>
        <TileGrid items={shown} priority={3} />
      </>
    );
  }
  return <><QuerySync />{body}</>;
}
