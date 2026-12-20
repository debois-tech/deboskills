import { describe, expect, it } from "vitest";
import { lessonType, splitLegacyBooklet, toLesson, type StoredLesson } from "./lessons";

const vid = (id: string, section = ""): StoredLesson => ({ id, title: `V${id}`, video_url: "https://youtu.be/dQw4w9WgXcQ", section });
const mk = () => { let n = 0; return () => `new-${++n}`; };

describe("lesson type", () => {
  it("is video unless it says booklet", () => {
    expect(lessonType({})).toBe("video");
    expect(lessonType({ type: "nonsense" })).toBe("video");
    expect(lessonType({ type: "booklet" })).toBe("booklet");
  });
  it("fills defaults for an old row and drops the unused field", () => {
    expect(toLesson({ id: "a", title: "A", video_url: "u" })).toEqual({ id: "a", title: "A", type: "video", video_url: "u", body: "", section: "", preview: false });
    expect(toLesson({ id: "b", title: "B", type: "booklet", video_url: "u", body: "t" })).toMatchObject({ type: "booklet", video_url: "", body: "t" });
  });
});

describe("splitLegacyBooklet", () => {
  it("appends a booklet lesson in its own section when the course has sections, and clears the old field", () => {
    const input = { lessons: [vid("1", "Week 1")], booklet: "# Notes\n" };
    const r = splitLegacyBooklet(input, "Sample: Cloud", mk());
    expect(r.changed).toBe(true);
    expect(r.booklet).toBe("");
    expect(r.lessons).toHaveLength(2);
    expect(r.lessons[1]).toEqual({ id: "new-1", title: "Cloud booklet", type: "booklet", body: "# Notes", section: "Booklet", preview: false });
    expect(r.lessons[0]).toBe(input.lessons[0]); // existing lessons untouched
  });
  it("joins a flat list without inventing a section", () => {
    expect(splitLegacyBooklet({ lessons: [vid("1")], booklet: "x" }, "Sample: A", mk()).lessons[1].section).toBe("");
  });
  it("is idempotent: converted output converts to nothing", () => {
    const once = splitLegacyBooklet({ lessons: [vid("1")], booklet: "x" }, "Sample: A", mk());
    const twice = splitLegacyBooklet({ lessons: once.lessons, booklet: once.booklet }, "Sample: A", mk());
    expect(twice.changed).toBe(false);
    expect(twice.lessons).toEqual(once.lessons);
  });
  it("does not add a second lesson when one already holds the same text", () => {
    const r = splitLegacyBooklet({ lessons: [{ id: "b", title: "B", type: "booklet", body: "x" }], booklet: " x " }, "A", mk());
    expect(r).toMatchObject({ changed: true, booklet: "", added: null });
    expect(r.lessons).toHaveLength(1);
  });
  it("skips a program with no course booklet", () => {
    expect(splitLegacyBooklet({ lessons: [vid("1")], booklet: "  \n" }, "A", mk()).changed).toBe(false);
  });
});
