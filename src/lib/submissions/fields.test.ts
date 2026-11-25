import { describe, expect, it } from "vitest";
import { asObject, contactErrors, parseUtm, s, t } from "./fields";

const L = { name: 100, email: 254 };

describe("contactErrors", () => {
  it("asks for all three, in form order", () => expect(Object.keys(contactErrors({ name: " ", email: "", phone: "" }, L))).toEqual(["name", "email", "phone"]));
  it("accepts a normal contact", () => expect(contactErrors({ name: "Asha", email: "a@b.co", phone: "+91 98765 43210" }, L)).toEqual({}));
  it("rejects a bad email, a short phone and a long name", () => {
    const e = contactErrors({ name: "x".repeat(101), email: "nope", phone: "12345" }, L);
    expect(e.name).toMatch(/under 100/);
    expect(e.email).toMatch(/valid email/);
    expect(e.phone).toMatch(/10 digits/);
  });
});

describe("parsing helpers", () => {
  it("s() trims and caps, t() only trims, both ignore non-strings", () => {
    expect(s({ a: "  hello  " }, "a", 3)).toBe("hel");
    expect(t({ a: "  hello  " }, "a")).toBe("hello");
    expect(s({ a: 5 }, "a", 9) + t({}, "a")).toBe("");
  });
  it("asObject refuses arrays and primitives", () => {
    expect(asObject([])).toBeNull();
    expect(asObject("x")).toBeNull();
    expect(asObject({})).toEqual({});
  });
  it("parseUtm keeps five capped tags and survives garbage", () => {
    expect(parseUtm({ source: "g", campaign: "c".repeat(500), extra: "drop" }).campaign).toHaveLength(120);
    expect(parseUtm("junk")).toEqual({ source: "", medium: "", campaign: "", term: "", content: "" });
  });
});
