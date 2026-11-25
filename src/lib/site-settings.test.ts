import { describe, expect, it } from "vitest";
import { NAV } from "@/content/site";
import { cleanHref, cleanSocial, digitsOnly, parseIntegrationsForm, parseNavForm, parseSettingsForm, readStored, resolveFooter, resolveHeaderNav, resolveSettings, waLink, type NavRow } from "./site-settings";

const form = (entries: Record<string, string>) => { const fd = new FormData(); for (const [k, v] of Object.entries(entries)) fd.append(k, v); return fd; };
const row = (o: Partial<NavRow>): NavRow => ({ area: "header", group_label: "", label: "L", href: "/x", position: 0, is_enabled: true, ...o });

describe("cleanHref", () => {
  it("accepts site paths and web addresses only", () => {
    expect(cleanHref("/programs")).toBe("/programs");
    expect(cleanHref("/")).toBe("/");
    expect(cleanHref("https://example.org/a")).toBe("https://example.org/a");
    for (const bad of ["javascript:alert(1)", "//evil.test", "/\\evil.test", "/a b", "ftp://x", "programs", ""]) expect(cleanHref(bad), bad).toBeNull();
  });
});

describe("settings parsing", () => {
  it("keeps digits only for WhatsApp and builds a link only with a number", () => {
    expect(digitsOnly("+91 98765-43210")).toBe("919876543210");
    expect(waLink("", "hi")).toBe("");
    expect(waLink("919876543210", "Hi there")).toBe("https://wa.me/919876543210?text=Hi%20there");
  });
  it("drops social links that are not http(s) or have no name, and caps the count", () => {
    const items = [{ label: "LinkedIn", url: "https://linkedin.com/x" }, { label: "Bad", url: "javascript:1" }, { label: "", url: "https://x.test" }, ...Array.from({ length: 20 }, (_, i) => ({ label: `L${i}`, url: "https://a.test" }))];
    const out = cleanSocial(items);
    expect(out).toHaveLength(12);
    expect(out[0].label).toBe("LinkedIn");
    expect(cleanSocial("junk")).toEqual([]);
  });
  it("re-validates stored values and fills blanks from the fallback", () => {
    const stored = readStored([{ key: "contact", value: { email: "not an email", phone: "+91 98765 43210" } }, { key: "integrations", value: { gaId: "G-ABC123", whatsappNumber: "+91 9876", whatsappEnabled: false } }, { key: "branding", value: { tagline: "Hi" }, image_path: "logo.png" }]);
    expect([stored.email, stored.phone, stored.gaId, stored.whatsappNumber, stored.whatsappEnabled, stored.logoPath, stored.tagline]).toEqual(["", "+91 98765 43210", "G-ABC123", "919876", false, "logo.png", "Hi"]);
    const empty = resolveSettings([]);
    expect(empty.tagline).toBeTruthy();
    expect(empty.whatsappMessage).toMatch(/DeboSkills/);
    expect(empty.whatsappEnabled).toBe(true);
  });
  it("validates the settings and integrations forms", () => {
    const bad = parseSettingsForm(form({ email: "nope", phone: "abc", "social[0][label]": "X", "social[0][url]": "javascript:1" }));
    expect([bad.errors.email, bad.errors.phone, bad.errors.social].every(Boolean)).toBe(true);
    const good = parseSettingsForm(form({ email: "a@b.co", phone: "+91 98765 43210", "social[0][label]": "LinkedIn", "social[0][url]": "https://linkedin.com/x" }));
    expect(good.errors).toEqual({});
    expect(good.value.social).toHaveLength(1);
    expect(parseIntegrationsForm(form({ gaId: "bad id!", whatsappNumber: "12" })).errors).toMatchObject({ gaId: expect.any(String), whatsappNumber: expect.any(String) });
    const ok = parseIntegrationsForm(form({ gaId: "G-ABC123", whatsappNumber: "+91 98765 43210", whatsappEnabled: "on" }));
    expect(ok.errors).toEqual({});
    expect(ok.value).toMatchObject({ whatsappNumber: "919876543210", whatsappEnabled: true });
  });
});

describe("navigation", () => {
  it("falls back to the typed menu and button when the header has no rows", () => {
    const nav = resolveHeaderNav([]);
    expect(nav.items.map((i) => i.label)).toEqual(NAV.map((n) => n.label));
    expect(nav.cta.label).toBe("Apply now");
  });
  it("uses enabled rows in position order, takes the cta row out of the menu and refuses unsafe links", () => {
    const nav = resolveHeaderNav([
      row({ label: "B", href: "/b", position: 2 }), row({ label: "A", href: "/a", position: 1 }), row({ label: "Off", href: "/off", is_enabled: false }),
      row({ label: "Evil", href: "javascript:1" }), row({ label: "Join", href: "https://example.org", group_label: "cta", position: 9 }),
    ]);
    expect(nav.items.map((i) => i.label)).toEqual(["A", "B"]);
    expect(nav.cta).toEqual({ label: "Join", href: "https://example.org/", external: true });
  });
  it("groups footer links by heading in order of first appearance, and returns null when empty", () => {
    expect(resolveFooter([])).toBeNull();
    const cols = resolveFooter([row({ area: "footer", group_label: "Learn", label: "P", href: "/p", position: 0 }), row({ area: "footer", group_label: "Legal", label: "T", href: "/t", position: 1 }), row({ area: "footer", group_label: "Learn", label: "C", href: "/c", position: 2 })]);
    expect(cols?.map((c) => [c.heading, c.links.map((l) => l.label)])).toEqual([["Learn", ["P", "C"]], ["Legal", ["T"]]]);
  });
  it("parses the header form: errors land on the right row, blank rows are skipped, the cta becomes a last row", () => {
    const fd = new FormData();
    fd.append("items[0][label]", "Home"); fd.append("items[0][href]", "/"); fd.append("items[0][enabled]", "on");
    fd.append("items[1][label]", ""); fd.append("items[1][href]", "");
    fd.append("items[2][label]", "Bad"); fd.append("items[2][href]", "javascript:1");
    fd.append("ctaLabel", "Join"); fd.append("ctaHref", "/apply");
    const r = parseNavForm(fd, "header");
    expect(Object.keys(r.errors)).toEqual(["items.2.href"]);
    expect(r.items.map((i) => [i.label, i.group_label, i.is_enabled])).toEqual([["Home", "", true], ["Bad", "", false], ["Join", "cta", true]]);
  });
  it("needs a column heading in the footer and both cta fields in the header", () => {
    const fd = new FormData(); fd.append("items[0][label]", "P"); fd.append("items[0][href]", "/p");
    expect(parseNavForm(fd, "footer").errors["items.0.groupLabel"]).toBeTruthy();
    expect(parseNavForm(form({ ctaLabel: "Join" }), "header").errors.ctaHref).toBeTruthy();
    expect(parseNavForm(form({ ctaHref: "/x" }), "header").errors.ctaLabel).toBeTruthy();
  });
});
