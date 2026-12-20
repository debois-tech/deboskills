import { describe, expect, it } from "vitest";
import { matchesFilters, programPrice, splitForYou, TILE_FILTERS, type TileItem } from "./items";
import { safeNext } from "./next";
import { clampNote, NOTE_MAX, notesTableMissing } from "./notes";
import { noticeKind } from "./notices";
import { youtubeEmbed } from "./youtube";

describe("youtubeEmbed", () => {
  it.each(["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3", "https://m.youtube.com/shorts/dQw4w9WgXcQ", "https://youtube.com/embed/dQw4w9WgXcQ"])("accepts %s", (u) => {
    expect(youtubeEmbed(u)).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
  });
  it.each(["", "javascript:alert(1)", "https://vimeo.com/123", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", "https://youtu.be/short"])("refuses %s", (u) => {
    expect(youtubeEmbed(u)).toBeNull();
  });
});

describe("noticeKind", () => {
  const now = new Date("2027-03-10T10:00:00+05:30");
  it.each([
    ["2027-03-10T09:30:00+05:30", null, "live"],
    ["2027-03-10T07:00:00+05:30", null, null],
    ["2027-03-10T07:00:00+05:30", "2027-03-10T12:00:00+05:30", "live"],
    ["2027-03-10T23:30:00+05:30", null, "today"],
    ["2027-03-11T00:30:00+05:30", null, "tomorrow"],
    ["2027-03-14T10:00:00+05:30", null, "upcoming"],
    [null, null, null],
  ])("%s to %s is %s", (start, end, want) => {
    expect(noticeKind(start, end, now)).toBe(want);
  });
});

describe("prices and interests", () => {
  it("shows Free only when the program is not paid", () => {
    expect(programPrice({ isPaid: false, feeAmount: 500, discountedFeeAmount: null })).toBe("Free");
    expect(programPrice({ isPaid: true, feeAmount: null, discountedFeeAmount: null })).toBe("Price on request");
    expect(programPrice({ isPaid: true, feeAmount: 1000, discountedFeeAmount: 900 })).toBe("₹900");
  });
  it("puts matching items first and loses none", () => {
    const items = [{ tagIds: ["a"] }, { tagIds: [] }, { tagIds: ["b", "c"] }];
    expect(splitForYou(items, ["c"])).toEqual({ forYou: [items[2]], rest: [items[0], items[1]] });
    expect(splitForYou(items, [])).toEqual({ forYou: [], rest: items });
  });
});

describe("safeNext", () => {
  it.each(["/events/docker", "/programs/git-basics", "/account/courses?a=1"])("keeps %s", (p) => expect(safeNext(p)).toBe(p));
  it.each([null, "", "events", "//evil.example", "/\\evil.example", "https://evil.example", "/a b", "/a\nb", "/.//evil.example", "/..//evil.example", "/%2e//evil.example", "/x/..//evil.example/phish"])("refuses %j", (p) => expect(safeNext(p)).toBeNull());
});

describe("search chips", () => {
  const item = { id: "1", href: "/", title: "", text: "", imagePath: "", chips: [], price: "Free", free: true, mode: "online", tagIds: [] } satisfies TileItem;
  const tick = (...keys: string[]) => TILE_FILTERS.filter((f) => keys.includes(f.key));
  it("ORs within a group and ANDs across groups", () => {
    expect(matchesFilters(item, [])).toBe(true);
    expect(matchesFilters(item, tick("free", "paid"))).toBe(true);
    expect(matchesFilters(item, tick("online", "offline"))).toBe(true);
    expect(matchesFilters(item, tick("paid", "online"))).toBe(false);
    expect(matchesFilters(item, tick("free", "offline"))).toBe(false);
  });
});

describe("lesson notes helpers", () => {
  it("normalises newlines and drops NUL characters", () => {
    expect(clampNote("a\r\nb\rc\0d")).toEqual({ body: "a\nb\ncd", tooLong: false });
    expect(clampNote(undefined)).toEqual({ body: "", tooLong: false });
  });
  it("flags only text over the limit", () => {
    expect(clampNote("x".repeat(NOTE_MAX)).tooLong).toBe(false);
    expect(clampNote("x".repeat(NOTE_MAX + 1)).tooLong).toBe(true);
  });
  it("recognises a missing notes table, and nothing else", () => {
    expect(notesTableMissing({ code: "42P01" })).toBe(true);
    expect(notesTableMissing({ code: "PGRST205", message: "Could not find the table 'public.lesson_notes' in the schema cache" })).toBe(true);
    expect(notesTableMissing({ code: "42501", message: "permission denied" })).toBe(false);
    expect(notesTableMissing(null)).toBe(false);
  });
});
