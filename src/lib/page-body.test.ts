import { describe, expect, it } from "vitest";
import { normaliseBody, parseParagraphs, parseSections, serializeSections } from "./page-body";

describe("parseSections", () => {
  it("splits on ## headings and blank-line paragraphs", () => {
    expect(parseSections("## One\n\nA first.\n\nA second.\n\n## Two\n\nOnly.")).toEqual([
      { heading: "One", paragraphs: ["A first.", "A second."] },
      { heading: "Two", paragraphs: ["Only."] },
    ]);
  });
  it("accepts CRLF from a textarea and text right under a heading", () => {
    expect(parseSections("## One\r\nA line.\r\n\r\nMore.")).toEqual([{ heading: "One", paragraphs: ["A line.", "More."] }]);
  });
  it("keeps text before the first heading as an unnamed section", () => {
    expect(parseSections("Intro.\n\n## H\n\nBody.")).toEqual([{ heading: "", paragraphs: ["Intro."] }, { heading: "H", paragraphs: ["Body."] }]);
  });
  it("is empty for an empty body and ignores a bare ##", () => {
    expect(parseSections("  \n ")).toEqual([]);
    expect(parseSections("##\n\nx")).toEqual([{ heading: "", paragraphs: ["##", "x"] }]);
  });
  it("round-trips through serializeSections", () => {
    const s = [{ heading: "A", paragraphs: ["p1", "p2"] }, { heading: "B", paragraphs: ["p3"] }];
    expect(parseSections(serializeSections(s))).toEqual(s);
  });
});

describe("parseParagraphs / normaliseBody", () => {
  it("returns blank-line separated paragraphs with single line breaks folded", () => {
    expect(parseParagraphs("One\r\nstill one.\r\n\r\nTwo.")).toEqual(["One still one.", "Two."]);
    expect(normaliseBody("a\r\nb\r")).toBe("a\nb");
  });
});
