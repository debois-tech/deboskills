import { describe, expect, it } from "vitest";
import { siteHref } from "./url";

describe("siteHref (the one rule for stored links)", () => {
  it("accepts site paths and http(s) addresses", () => {
    expect(siteHref("/programs")).toBe("/programs");
    expect(siteHref("/")).toBe("/");
    expect(siteHref(" https://example.org/a ")).toBe("https://example.org/a");
  });
  it("refuses protocol-relative links, scripts, spaces and backslashes", () => {
    for (const bad of ["//evil.example", "javascript:alert(1)", "mailto:a@b.co", "/a b", "/a\\b", "ftp://x", "programs", ""]) expect(siteHref(bad), bad).toBeNull();
  });
  it("caps the length", () => expect(siteHref(`/${"a".repeat(400)}`)).toBe(`/${"a".repeat(299)}`));
});
