import { describe, expect, it } from "vitest";
import { csvCell, lines, parseProgramForm, readRows, slugify } from "./program-form";
import { sniffImage } from "./media";

const form = (entries: Record<string, string>) => { const fd = new FormData(); for (const [k, v] of Object.entries(entries)) fd.append(k, v); return fd; };

describe("slugify", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("AI & ML: Foundations!")).toBe("ai-ml-foundations");
    expect(slugify("  Café  Cloud ")).toBe("cafe-cloud");
    expect(slugify("../../etc/passwd")).toBe("etc-passwd");
  });
});

describe("lines", () => {
  it("returns one trimmed item per non-blank line", () => expect(lines(" a \r\n\n b\n  ")).toEqual(["a", "b"]));
});

describe("readRows", () => {
  it("reads repeated groups in index order and tolerates gaps", () => {
    const rows = readRows(form({ "modules[3][title]": "C", "modules[0][title]": "A", "modules[0][tools]": "x", "faqs[0][question]": "ignored" }), "modules");
    expect(rows).toEqual([{ title: "A", tools: "x" }, { title: "C" }]);
  });
});

describe("parseProgramForm", () => {
  it("derives a slug from the title and defaults to draft", () => {
    const { value, errors } = parseProgramForm(form({ title: "Cloud Basics" }));
    expect(errors).toEqual({});
    expect(value.slug).toBe("cloud-basics");
    expect(value.status).toBe("draft");
  });
  it("requires a title", () => expect(parseProgramForm(form({ title: " " })).errors.title).toBeTruthy());
  it("ignores unknown enum values instead of trusting them", () => {
    const { value, errors } = parseProgramForm(form({ title: "X", status: "hacked", mode: "teleport", level: "god" }));
    expect(value.status).toBe("draft");
    expect(value.mode).toBeNull();
    expect(errors.mode && errors.level).toBeTruthy();
  });
  it("drops blank rows and flags half-filled ones", () => {
    const ok = parseProgramForm(form({ title: "X", "modules[0][title]": "", "faqs[0][question]": "", "faqs[0][answer]": "" }));
    expect(ok.value.modules).toEqual([]);
    expect(ok.value.faqs).toEqual([]);
    const bad = parseProgramForm(form({ title: "X", "modules[0][topics]": "a", "faqs[0][question]": "Q?" }));
    expect(bad.errors.modules).toBeTruthy();
    expect(bad.errors.faqs).toBeTruthy();
  });
  it("only publishes an FAQ when its box is ticked", () => {
    const { value } = parseProgramForm(form({ title: "X", "faqs[0][question]": "Q?", "faqs[0][answer]": "A", "faqs[0][isPublished]": "on", "faqs[1][question]": "Q2", "faqs[1][answer]": "A2" }));
    expect(value.faqs.map((f) => f.isPublished)).toEqual([true, false]);
  });
});

describe("sniffImage", () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  it("recognises real images by their bytes", () => expect(sniffImage(png)?.type).toBe("image/png"));
  it("refuses a script renamed to .png", () => expect(sniffImage(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull());
  it("refuses an SVG", () => expect(sniffImage(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull());
});

describe("csvCell", () => {
  it("quotes and escapes", () => expect(csvCell('He said "hi", ok')).toBe('"He said ""hi"", ok"'));
  it("neutralises spreadsheet formulas", () => {
    for (const evil of ["=HYPERLINK(\"http://x\")", "+1+1", "-2+3", "@SUM(A1)"]) expect(csvCell(evil).startsWith('"\'')).toBe(true);
  });
  it("renders empty values as empty cells", () => expect(csvCell(null)).toBe('""'));
});
