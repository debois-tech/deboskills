import { describe, expect, it } from "vitest";
import { SAMPLE_PROGRAMS } from "./data/sample";
import { hasFilters, matchingIds, parseProgramFilters, programFacet, type ProgramFacet } from "./program-filters";

const f = (q: string) => parseProgramFilters(new URLSearchParams(q));
const facets: ProgramFacet[] = [
  { id: "a", category: "ai-ml", tools: ["Python"], level: "beginner", modes: ["online"], open: true },
  { id: "b", category: "cloud", tools: ["AWS"], level: "advanced", modes: ["offline", "online"], open: false },
];

describe("programFacet", () => {
  const [sample] = SAMPLE_PROGRAMS;
  it("takes modes from batches when the program has none, and flags an open batch", () => {
    const batch = sample.batches[0];
    const batchOnly = programFacet({ ...sample, mode: null, batches: [{ ...batch, mode: "offline" }] });
    expect(batchOnly.modes).toEqual(["offline"]);
    expect(batchOnly.open).toBe(true);
    expect(programFacet({ ...sample, mode: null, batches: [] })).toMatchObject({ modes: [], open: false });
  });
});

describe("program filters", () => {
  it("parses the URL and detects an unfiltered list", () => {
    expect(hasFilters(f(""))).toBe(false);
    expect(f("category=ai-ml&open=1")).toMatchObject({ category: "ai-ml", open: true });
  });
  it("ANDs the active filters; unknown values match nothing", () => {
    expect([...matchingIds(facets, f("category=ai-ml"))]).toEqual(["a"]);
    expect([...matchingIds(facets, f("tech=aws&mode=offline"))]).toEqual(["b"]);
    expect([...matchingIds(facets, f("open=1&level=advanced"))]).toEqual([]);
    expect(matchingIds(facets, f("category=nope")).size).toBe(0);
  });
});
