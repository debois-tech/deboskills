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
  it("reads the Talk to us toggle", () => {
    expect(parseProgramForm(form({ title: "X", talkToUs: "on" })).value.talkToUs).toBe(true);
    expect(parseProgramForm(form({ title: "X" })).value.talkToUs).toBe(false);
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

describe("parseProgramForm lessons", () => {
  const id = "3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b", id2 = "7a1c9d2e-6b5f-4a3e-8c1d-2e3f4a5b6c7d";
  it("trims and caps the section and reads the preview tick", () => {
    const { value, errors } = parseProgramForm(form({ title: "X", "lessons[0][title]": "Intro", "lessons[0][video_url]": " https://youtu.be/dQw4w9WgXcQ ", "lessons[0][section]": `  ${"s".repeat(130)}`, "lessons[0][preview]": "on", "lessons[1][title]": "Later" }));
    expect(errors).toEqual({});
    expect(value.content.lessons[0]).toMatchObject({ video_url: "https://youtu.be/dQw4w9WgXcQ", section: "s".repeat(120), preview: true });
    expect(value.content.lessons[1]).toMatchObject({ video_url: "", section: "", preview: false });
  });
  it("lets an unchanged stored link through, but not a changed or unsafe one", () => {
    const save = (video_url: string, saved: string) => parseProgramForm(form({ title: "X", "lessons[0][title]": "Old", "lessons[0][video_url]": video_url, "lessons[0][saved]": saved })).errors.lessons;
    expect(save("https://vimeo.com/12345", "https://vimeo.com/12345")).toBeUndefined();
    expect(save("https://vimeo.com/999", "https://vimeo.com/12345")).toMatch(/Lesson 1/);
    expect(save("javascript:alert(1)", "javascript:alert(1)")).toMatch(/Lesson 1/);
  });
  it("keeps lesson ids through a reorder", () => {
    const { value } = parseProgramForm(form({ title: "X", "lessons[0][id]": id2, "lessons[0][title]": "B", "lessons[1][id]": id, "lessons[1][title]": "A" }));
    expect(value.content.lessons.map((l) => l.id)).toEqual([id2, id]);
  });
  it("drops a blank row even when it inherited a section", () => {
    expect(parseProgramForm(form({ title: "X", "lessons[0][section]": "Week 1" })).value.content.lessons).toEqual([]);
  });
  it.each(["https://drive.google.com/file/d/abc/view", "https://vimeo.com/12345", "https://youtu.be/short", "javascript:alert(1)", "not a link"])("rejects %s and names the lesson", (url) => {
    const { errors } = parseProgramForm(form({ title: "X", "lessons[0][title]": "Intro", "lessons[1][title]": "Setup", "lessons[1][video_url]": url }));
    expect(errors.lessons).toMatch(/^Lesson 2 \(Setup\): /);
  });
  it("asks for a title when only a link was pasted", () => {
    expect(parseProgramForm(form({ title: "X", "lessons[0][video_url]": "https://youtu.be/dQw4w9WgXcQ" })).errors.lessons).toBe("Lesson 1: Give this lesson a title.");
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
