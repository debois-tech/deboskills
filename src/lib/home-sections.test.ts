import { describe, expect, it } from "vitest";
import { readSectionForm } from "./admin/homepage-form";
import { HOME_SECTION_KEYS, defaultContent, parseContent, pickItems, resolveHomepage, safeHref, sectionFingerprint, toPayload } from "./home-sections";

const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222", C = "33333333-3333-4333-8333-333333333333";
const form = (entries: Record<string, string | string[]>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  return fd;
};

describe("safeHref", () => {
  it("accepts site paths and web addresses only", () => {
    expect(safeHref("/programs")).toBe("/programs");
    expect(safeHref("https://example.org/x")).toBe("https://example.org/x");
    for (const bad of ["javascript:alert(1)", "//evil.example", "mailto:a@b.co", "programs", "/a b", ""]) expect(safeHref(bad), bad).toBe("");
  });
});

describe("parseContent", () => {
  it("drops fields the section does not own, caps text and removes bad links and ids", () => {
    const c = parseContent("programs", { title: "x".repeat(500), lead: "L", body: ["no"], primary: { label: "A", href: "/a" }, ids: [A, "nope", A, B], metrics: [{ label: "x", value: "y" }] });
    expect(c.title).toHaveLength(120);
    expect(c.body).toEqual([]);
    expect(c.primary).toEqual({ label: "", href: "" });
    expect(c.metrics).toEqual([]);
    expect(c.ids).toEqual([A, B]);
  });
  it("needs both halves of a button", () => {
    expect(parseContent("cta", { primary: { label: "Go", href: "javascript:1" }, secondary: { label: "", href: "/x" } })).toMatchObject({ primary: { label: "", href: "" }, secondary: { label: "", href: "" } });
    expect(parseContent("cta", { primary: { label: "Go", href: "/go" } }).primary).toEqual({ label: "Go", href: "/go" });
  });
  it("keeps only metrics with a label and a value, and steps with a name", () => {
    expect(parseContent("trust", { metrics: [{ label: "Students", value: "100" }, { label: "No value", value: "" }, "junk"] }).metrics).toEqual([{ label: "Students", value: "100", description: "" }]);
    expect(parseContent("why", { steps: [{ name: "Learn", body: "b" }, { name: "", body: "orphan" }] }).steps).toEqual([{ name: "Learn", body: "b" }]);
  });
  it("survives garbage", () => {
    for (const junk of [null, 5, "x", [], { ids: "x", metrics: 3, steps: {} }]) expect(() => parseContent("faqs", junk)).not.toThrow();
  });
});

describe("resolveHomepage", () => {
  it("with nothing stored gives every section its default, hero first, in PRD order", () => {
    const s = resolveHomepage([]);
    expect(s.map((x) => x.key)).toEqual([...HOME_SECTION_KEYS]);
    expect(s.every((x) => x.isEnabled)).toBe(true);
    expect(s[0].content.primary.href).toBe("/programs");
    expect(s.find((x) => x.key === "why")!.content.steps.map((x) => x.name)).toEqual(["Learn", "Practise", "Build", "Showcase", "Grow"]);
    expect(s.find((x) => x.key === "trust")!.content.metrics).toEqual([]);
  });
  it("merges a stored section over the default and falls back for empty strings", () => {
    const s = resolveHomepage([{ key: "cta", position: 12, is_enabled: true, content: { title: "Join us", lead: "", primary: { label: "", href: "" } } }]);
    const cta = s.find((x) => x.key === "cta")!;
    expect(cta.content.title).toBe("Join us");
    expect(cta.content.lead).toBe(defaultContent("cta").lead);
    expect(cta.content.primary).toEqual(defaultContent("cta").primary);
  });
  it("honours stored order and switches, but the hero is always first and always on", () => {
    const s = resolveHomepage([
      { key: "faqs", position: 0, is_enabled: true }, { key: "hero", position: 9, is_enabled: false }, { key: "programs", position: 1, is_enabled: false },
    ]);
    expect(s[0].key).toBe("hero");
    expect(s[0].isEnabled).toBe(true);
    expect(s[1].key).toBe("faqs");
    expect(s.find((x) => x.key === "programs")!.isEnabled).toBe(false);
  });
  it("ignores unknown keys and keeps images only on sections that have one", () => {
    const s = resolveHomepage([{ key: "bogus", position: 0 }, { key: "hero", image_path: "media/a.png" }, { key: "faqs", image_path: "media/b.png" }]);
    expect(s.map((x) => x.key)).not.toContain("bogus");
    expect(s.find((x) => x.key === "hero")!.imagePath).toBe("media/a.png");
    expect(s.find((x) => x.key === "faqs")!.imagePath).toBe("");
  });
  it("round trips through the stored payload", () => {
    const s = resolveHomepage([{ key: "programs", position: 3, is_enabled: false, content: { ids: [A] } }]);
    const back = resolveHomepage(toPayload(s).sections);
    expect(back.map(sectionFingerprint)).toEqual(s.map(sectionFingerprint));
    expect(toPayload(s).sections.find((x) => x.key === "programs")!.content).toEqual({ title: s.find((x) => x.key === "programs")!.content.title, lead: s.find((x) => x.key === "programs")!.content.lead, ids: [A] });
  });
});

describe("pickItems", () => {
  const items = [{ id: A, isFeatured: false }, { id: B, isFeatured: true }, { id: C, isFeatured: false }];
  it("returns picks in the order picked and skips ids that are not published", () => {
    expect(pickItems(items, [C, "gone", A], 4).map((x) => x.id)).toEqual([C, A]);
  });
  it("falls back to featured first, then the default order, cut to the limit", () => {
    expect(pickItems(items, [], 2).map((x) => x.id)).toEqual([B, A]);
    expect(pickItems(items, ["gone"], 4).map((x) => x.id)).toEqual([B, A, C]);
  });
  it("can narrow only the fallback pool", () => {
    expect(pickItems(items, [], 4, [items[2]]).map((x) => x.id)).toEqual([C]);
    expect(pickItems(items, [A], 4, [items[2]]).map((x) => x.id)).toEqual([A]);
  });
});

describe("readSectionForm", () => {
  it("reads ticked items ordered by their number", () => {
    const { content, errors } = readSectionForm("programs", form({ title: "", pick: [A, B, C], [`order:${A}`]: "3", [`order:${B}`]: "1", [`order:${C}`]: "" }));
    expect(errors).toEqual({});
    expect(content.ids).toEqual([B, A, C]);
    expect(content.title).toBe(defaultContent("programs").title);
  });
  it("flags a half-filled or unsafe button beside the field", () => {
    expect(readSectionForm("cta", form({ primaryLabel: "Go", primaryHref: "" })).errors.primaryHref).toBeTruthy();
    expect(readSectionForm("cta", form({ primaryLabel: "", primaryHref: "/x" })).errors.primaryLabel).toBeTruthy();
    expect(readSectionForm("cta", form({ primaryLabel: "Go", primaryHref: "javascript:1" })).errors.primaryHref).toBeTruthy();
    expect(readSectionForm("cta", form({ primaryLabel: "Go", primaryHref: "/go", secondaryLabel: "", secondaryHref: "" })).errors).toEqual({});
  });
  it("needs a label and a value on every metric, and a name on every step", () => {
    expect(readSectionForm("trust", form({ "metrics[0][label]": "Students", "metrics[0][value]": "" })).errors.metrics).toBeTruthy();
    expect(readSectionForm("trust", form({ "metrics[0][label]": "Students", "metrics[0][value]": "100" }))).toMatchObject({ errors: {}, content: { metrics: [{ label: "Students", value: "100" }] } });
    expect(readSectionForm("why", form({ "steps[0][name]": "", "steps[0][body]": "x" })).errors.steps).toBeTruthy();
  });
  it("splits the about text into paragraphs and reads the image only where one is allowed", () => {
    const a = readSectionForm("about", form({ body: "One.\n\nTwo.", image: "media/a.png" }));
    expect(a.content.body).toEqual(["One.", "Two."]);
    expect(a.imagePath).toBe("media/a.png");
    expect(readSectionForm("faqs", form({ image: "media/a.png" })).imagePath).toBe("");
  });
});
