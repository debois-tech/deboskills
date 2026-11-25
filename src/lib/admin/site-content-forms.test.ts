import { describe, expect, it } from "vitest";
import { parseEmailList, parseFormSettings, parsePageForm, parseSeoForm, SEO_PATHS } from "./site-content-forms";

const form = (entries: Record<string, string>) => { const fd = new FormData(); for (const [k, v] of Object.entries(entries)) fd.append(k, v); return fd; };

describe("parsePageForm", () => {
  it("needs a known page and a title; only legal pages keep the reviewed tick", () => {
    expect(parsePageForm(form({ slug: "nope", title: "x" })).value).toBeNull();
    expect(parsePageForm(form({ slug: "terms" })).errors.title).toBeTruthy();
    expect(parsePageForm(form({ slug: "terms", title: "T", reviewed: "on", body: "a\r\n\r\nb" })).value).toMatchObject({ reviewed: true, body: "a\n\nb" });
    expect(parsePageForm(form({ slug: "about", title: "A", reviewed: "on" })).value?.reviewed).toBe(false);
  });
});

describe("parseSeoForm", () => {
  it("accepts only the fixed paths and caps the text", () => {
    expect(parseSeoForm(form({ path: "/admin" })).value).toBeNull();
    expect(parseSeoForm(form({ path: "/programs", title: "x".repeat(200), noindex: "on" })).value).toMatchObject({ path: "/programs", noindex: true });
    expect(parseSeoForm(form({ path: "/programs", title: "x".repeat(200) })).value?.title).toHaveLength(70);
  });
  it("every path is a plain site path the database accepts", () => { for (const p of SEO_PATHS) expect(p.path).toMatch(/^\/[a-z0-9/_-]*$/); });
});

describe("parseEmailList", () => {
  it("splits on lines, commas and semicolons, lower-cases, de-duplicates and reports bad entries", () => {
    expect(parseEmailList("A@x.com\nb@x.com, a@x.com; nope\n\n")).toEqual({ emails: ["a@x.com", "b@x.com"], bad: ["nope"] });
    expect(parseEmailList("")).toEqual({ emails: [], bad: [] });
  });
});

describe("parseFormSettings", () => {
  it("needs a known form, valid addresses and at most five", () => {
    expect(parseFormSettings(form({ formKey: "contact" })).value).toBeNull();
    expect(parseFormSettings(form({ formKey: "lead", notifyEmails: "bad" })).errors.notifyEmails).toMatch(/Not an email/);
    expect(parseFormSettings(form({ formKey: "lead", notifyEmails: "a@x.com\nb@x.com\nc@x.com\nd@x.com\ne@x.com\nf@x.com" })).errors.notifyEmails).toMatch(/at most 5/);
    expect(parseFormSettings(form({ formKey: "event", isEnabled: "on", confirmationMessage: "See you.", notifyEmails: "a@x.com" })).value).toEqual({ formKey: "event", isEnabled: true, confirmationMessage: "See you.", notifyEmails: ["a@x.com"] });
    expect(parseFormSettings(form({ formKey: "event" })).value?.isEnabled).toBe(false);
  });
});
