import { describe, expect, it } from "vitest";
import { emptyLead, parseLead, validateLead, type LeadInput } from "./leads";
import { normalisePhone } from "./submissions/fields";

const valid = (over: Partial<LeadInput> = {}): LeadInput => ({
  ...emptyLead("enquiry"), name: "Asha Patil", email: "asha@example.com", phone: "+91 98765 43210", consent: true, ...over,
});

describe("normalisePhone", () => {
  it("treats every way of writing one number as the same lead", () => {
    const keys = ["+91 98765 43210", "098765 43210", "9876543210", "+91-98765-43210", "(91) 98765 43210"].map(normalisePhone);
    expect(new Set(keys)).toEqual(new Set(["9876543210"]));
  });
  it("keeps all digits of a short number", () => expect(normalisePhone("12345")).toBe("12345"));
});

describe("validateLead", () => {
  it("accepts a complete lead", () => expect(validateLead(valid())).toEqual({}));
  it("requires name, email, phone and consent", () => {
    const e = validateLead(valid({ name: " ", email: "", phone: "", consent: false }));
    expect(Object.keys(e).sort()).toEqual(["consent", "email", "name", "phone"]);
  });
  it("rejects a malformed email and a too-short phone", () => {
    expect(validateLead(valid({ email: "not-an-email" })).email).toBeTruthy();
    expect(validateLead(valid({ phone: "12345678" })).phone).toBeTruthy();
  });
  it("needs an organisation only for institution enquiries", () => {
    expect(validateLead(valid({ intent: "institution" })).organization).toBeTruthy();
    expect(validateLead(valid({ intent: "institution", organization: "ABC College" }))).toEqual({});
  });
  it("rejects an unknown intent", () => expect(validateLead(valid({ intent: "spam" as never })).intent).toBeTruthy());
});

describe("parseLead", () => {
  it("returns null for anything that is not an object", () => {
    for (const bad of [null, undefined, "x", 4, []]) expect(parseLead(bad)).toBeNull();
  });
  it("drops unknown fields, trims, and caps UTM values", () => {
    const p = parseLead({ ...valid(), name: "  Asha  ", admin: true, utm: { source: "x".repeat(500), medium: 7 } })!;
    expect(p.name).toBe("Asha");
    expect(p).not.toHaveProperty("admin");
    expect(p.utm.source).toHaveLength(120);
    expect(p.utm.medium).toBe("");
  });
  it("never treats a non-boolean consent as consent", () => expect(parseLead({ ...valid(), consent: "true" })!.consent).toBe(false));
});

describe("application fields (apply as a learner)", () => {
  it("parseLead keeps the preferred batch and education, trimmed and capped", () => {
    const l = parseLead({ ...valid(), batch: "  11111111-1111-4111-8111-111111111111 ", education: "BTech ".repeat(60) });
    expect(l?.batch).toBe("11111111-1111-4111-8111-111111111111");
    expect(l?.education.length).toBeLessThanOrEqual(120);
  });
  it("defaults them to empty and rejects over-long values", () => {
    expect(parseLead(valid())?.batch).toBe("");
    expect(validateLead({ ...valid(), batch: "x".repeat(41) }).batch).toBeTruthy();
    expect(validateLead({ ...valid(), education: "x".repeat(121) }).education).toBeTruthy();
  });
});
