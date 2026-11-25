import { describe, expect, it } from "vitest";
import { emptyInternshipApplication, parseInternshipApplication, RESUME_PATH, validateInternshipApplication, type InternshipApplicationInput } from "./internships";
import { internshipIsOpen } from "./data/types";

const RESUME = "uploads/11111111-1111-4111-8111-111111111111.pdf";
const valid = (over: Partial<InternshipApplicationInput> = {}): InternshipApplicationInput => ({
  ...emptyInternshipApplication("cloud-intern"), name: "Meera Rao", email: "meera@example.com", phone: "+91 98765 43210", college: "ABC College", resume: RESUME, consent: true, ...over,
});

describe("validateInternshipApplication", () => {
  it("accepts a complete application", () => expect(validateInternshipApplication(valid())).toEqual({}));
  it("requires name, email, phone, college, resume and consent", () => {
    const e = validateInternshipApplication(emptyInternshipApplication("x"));
    for (const k of ["name", "email", "phone", "college", "resume", "consent"] as const) expect(e[k], k).toBeTruthy();
  });
  it("only accepts a resume path the server itself minted (uploads/<uuid>.pdf)", () => {
    for (const bad of ["", "uploads/x.pdf", "../uploads/11111111-1111-4111-8111-111111111111.pdf", "uploads/11111111-1111-4111-8111-111111111111.exe", "other/11111111-1111-4111-8111-111111111111.pdf"])
      expect(RESUME_PATH.test(bad), bad).toBe(false);
    expect(RESUME_PATH.test(RESUME)).toBe(true);
  });
  it("links are optional but must be http(s)", () => {
    expect(validateInternshipApplication(valid({ linkedin: "https://linkedin.com/in/me", github: "" }))).toEqual({});
    expect(validateInternshipApplication(valid({ github: "javascript:alert(1)" })).github).toBeTruthy();
    expect(validateInternshipApplication(valid({ linkedin: "not a link" })).linkedin).toBeTruthy();
  });
});

describe("parseInternshipApplication", () => {
  it("drops unknown fields, trims and caps", () => {
    const a = parseInternshipApplication({ ...valid(), name: "  Meera  ", evil: "<script>", skills: "x".repeat(900) });
    expect(a?.name).toBe("Meera");
    expect(a && "evil" in a).toBe(false);
    expect(a?.skills.length).toBe(900);
    expect(validateInternshipApplication(a!).skills).toBeTruthy();
  });
  it("refuses non-objects", () => { expect(parseInternshipApplication(null)).toBeNull(); expect(parseInternshipApplication([1])).toBeNull(); });
});

describe("internshipIsOpen", () => {
  const NOW = new Date("2027-03-10T06:30:00Z"); // 10 March, India time
  it("needs the Open phase", () => {
    expect(internshipIsOpen({ phase: "open", applicationDeadline: null }, NOW)).toBe(true);
    for (const phase of ["upcoming", "closed", "completed"] as const) expect(internshipIsOpen({ phase, applicationDeadline: null }, NOW)).toBe(false);
  });
  it("includes the deadline day and closes after it", () => {
    expect(internshipIsOpen({ phase: "open", applicationDeadline: "2027-03-10" }, NOW)).toBe(true);
    expect(internshipIsOpen({ phase: "open", applicationDeadline: "2027-03-09" }, NOW)).toBe(false);
  });
});
