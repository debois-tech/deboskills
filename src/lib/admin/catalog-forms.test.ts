import { describe, expect, it } from "vitest";
import { httpUrl } from "@/lib/url";
import { parseBatchForm, parseCertificationForm, parseInternshipForm, parseMentorForm, parseProjectForm, parseProviderForm, parseStoryForm } from "./catalog-forms";
import { parseProgramForm } from "./program-form";

const form = (entries: Record<string, string | string[]>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  return fd;
};
const ID = "11111111-1111-4111-8111-111111111111";
const ID2 = "22222222-2222-4222-8222-222222222222";

describe("program fees", () => {
  it("reads whole rupees, with commas or the rupee sign", () => {
    const { value, errors } = parseProgramForm(form({ title: "X", feeAmount: "₹12,500", discountedFeeAmount: "10000" }));
    expect(errors).toEqual({});
    expect([value.feeAmount, value.discountedFeeAmount]).toEqual([12500, 10000]);
  });
  it("treats an empty fee as not published", () => expect(parseProgramForm(form({ title: "X" })).value.feeAmount).toBeNull());
  it("rejects decimals, words and a discount above the fee", () => {
    expect(parseProgramForm(form({ title: "X", feeAmount: "12.5" })).errors.feeAmount).toBeTruthy();
    expect(parseProgramForm(form({ title: "X", feeAmount: "free" })).errors.feeAmount).toBeTruthy();
    expect(parseProgramForm(form({ title: "X", feeAmount: "100", discountedFeeAmount: "200" })).errors.discountedFeeAmount).toBeTruthy();
    expect(parseProgramForm(form({ title: "X", discountedFeeAmount: "200" })).errors.feeAmount).toBeTruthy();
  });
});

describe("program certification links", () => {
  it("keeps ticked certifications with their relationship, ignores bad ids and unknown relationships", () => {
    const { value } = parseProgramForm(form({ title: "X", cert: [ID, "not-an-id", ID, ID2], [`rel:${ID}`]: "exam_guidance", [`rel:${ID2}`]: "bogus" }));
    expect(value.certifications).toEqual([{ certificationId: ID, relationship: "exam_guidance" }, { certificationId: ID2, relationship: "preparation" }]);
  });
  it("rejects a category that is not an id", () => expect(parseProgramForm(form({ title: "X", categoryId: "x' or 1=1" })).errors.categoryId).toBeTruthy());
});

describe("parseBatchForm", () => {
  it("needs a program and keeps registration separate from status", () => {
    expect(parseBatchForm(form({})).errors.programId).toBeTruthy();
    const { value, errors } = parseBatchForm(form({ programId: ID, status: "full", registrationOpen: "on", seatsAvailable: "0" }));
    expect(errors).toEqual({});
    expect([value.status, value.registrationOpen, value.seatsAvailable, value.timezone]).toEqual(["full", true, 0, "Asia/Kolkata"]);
  });
  it("flags an end before the start, bad seats and bad time zones", () => {
    expect(parseBatchForm(form({ programId: ID, startDate: "2027-02-01", endDate: "2027-01-01" })).errors.endDate).toBeTruthy();
    expect(parseBatchForm(form({ programId: ID, seatsAvailable: "-3" })).errors.seatsAvailable).toBeTruthy();
    expect(parseBatchForm(form({ programId: ID, timezone: "Mars/Base" })).errors.timezone).toBeTruthy();
  });
  it("falls back to upcoming and hidden for unknown input", () => {
    const { value } = parseBatchForm(form({ programId: ID, status: "hacked" }));
    expect([value.status, value.isPublished]).toEqual(["upcoming", false]);
  });
});

describe("httpUrl", () => {
  it("accepts http(s) only", () => {
    expect(httpUrl("https://aws.amazon.com/certification/")).toContain("https://aws.amazon.com");
    expect(httpUrl("")).toBe("");
    expect(httpUrl("javascript:alert(1)")).toBeNull();
    expect(httpUrl("not a url")).toBeNull();
  });
});

describe("parseProviderForm", () => {
  it("makes a slug and rejects a script URL", () => {
    expect(parseProviderForm(form({ name: "Amazon Web Services" })).value.slug).toBe("amazon-web-services");
    expect(parseProviderForm(form({ name: "X", websiteUrl: "javascript:alert(1)" })).errors.websiteUrl).toBeTruthy();
  });
});

describe("parseCertificationForm", () => {
  it("requires a name and rejects unsafe links", () => {
    expect(parseCertificationForm(form({})).errors.name).toBeTruthy();
    expect(parseCertificationForm(form({ name: "X", officialUrl: "javascript:1" })).errors.officialUrl).toBeTruthy();
  });
  it("keeps offering flags separate and lists one item per line", () => {
    const { value } = parseCertificationForm(form({ name: "Cloud Practitioner", prepAvailable: "on", examDomains: "A\n\nB", providerId: ID }));
    expect([value.slug, value.prepAvailable, value.examFeeIncluded, value.examDomains, value.providerId, value.status]).toEqual(["cloud-practitioner", true, false, ["A", "B"], ID, "draft"]);
  });
  it("reads the Talk to us toggle", () => {
    expect(parseCertificationForm(form({ name: "X", talkToUs: "on" })).value.talkToUs).toBe(true);
    expect(parseCertificationForm(form({ name: "X" })).value.talkToUs).toBe(false);
  });
});

describe("dates and publishing rules", () => {
  it("rejects impossible calendar dates", () => {
    expect(parseBatchForm(form({ programId: ID, startDate: "2027-02-30" })).errors.startDate).toBeTruthy();
    expect(parseBatchForm(form({ programId: ID, startDate: "2027-02-28" })).errors.startDate).toBeUndefined();
  });
  it("will not publish a certification without its issuing provider", () => {
    expect(parseCertificationForm(form({ name: "X", status: "published" })).errors.providerId).toBeTruthy();
    expect(parseCertificationForm(form({ name: "X", status: "published", providerId: ID })).errors.providerId).toBeUndefined();
    expect(parseCertificationForm(form({ name: "X", status: "draft" })).errors.providerId).toBeUndefined();
  });
});

describe("parseInternshipForm", () => {
  it("needs a title, makes a slug and defaults to a draft in the upcoming phase", () => {
    expect(parseInternshipForm(form({})).errors.title).toBeTruthy();
    const { value } = parseInternshipForm(form({ title: "Cloud Intern" }));
    expect([value.slug, value.status, value.phase]).toEqual(["cloud-intern", "draft", "upcoming"]);
  });
  it("ignores unknown phase and status values", () => {
    const { value } = parseInternshipForm(form({ title: "X", phase: "hacked", status: "hacked", mode: "teleport" }));
    expect([value.phase, value.status, value.mode]).toEqual(["upcoming", "draft", null]);
  });
  it("reads lists one per line and real deadline dates only", () => {
    const { value, errors } = parseInternshipForm(form({ title: "X", responsibilities: ["a", "", "b"].join("\n"), applicationDeadline: "2027-02-30" }));
    expect(value.responsibilities).toEqual(["a", "b"]);
    expect(errors.applicationDeadline).toBeTruthy();
  });
});

describe("parseMentorForm", () => {
  it("needs a name, keeps expertise lines and drops bad or repeated program ids", () => {
    expect(parseMentorForm(form({})).errors.name).toBeTruthy();
    const { value, errors } = parseMentorForm(form({ name: "Asha", expertise: "Cloud\n\n Linux ", programIds: [ID, "x", ID, ID2], status: "published" }));
    expect(errors).toEqual({});
    expect(value.expertise).toEqual(["Cloud", "Linux"]);
    expect(value.programIds).toEqual([ID, ID2]);
  });
  it("accepts a web profile link only", () => {
    expect(parseMentorForm(form({ name: "A", linkedinUrl: "javascript:alert(1)" })).errors.linkedinUrl).toBeTruthy();
    expect(parseMentorForm(form({ name: "A", linkedinUrl: "https://www.linkedin.com/in/a" })).errors).toEqual({});
  });
});

describe("parseStoryForm", () => {
  it("needs a student name; a published story needs a quote or a video; a draft does not", () => {
    expect(parseStoryForm(form({})).errors.studentName).toBeTruthy();
    expect(parseStoryForm(form({ studentName: "S", status: "published" })).errors.quote).toBeTruthy();
    expect(parseStoryForm(form({ studentName: "S", status: "published", quote: "Great" })).errors).toEqual({});
    expect(parseStoryForm(form({ studentName: "S", status: "published", videoUrl: "https://v.test/x" })).errors).toEqual({});
    expect(parseStoryForm(form({ studentName: "S" })).errors).toEqual({});
  });
  it("rejects a non-web video link and a batch without its program", () => {
    expect(parseStoryForm(form({ studentName: "S", videoUrl: "ftp://x" })).errors.videoUrl).toBeTruthy();
    expect(parseStoryForm(form({ studentName: "S", batchId: ID })).errors.batchId).toBeTruthy();
    expect(parseStoryForm(form({ studentName: "S", programId: ID, batchId: ID2 })).value).toMatchObject({ programId: ID, batchId: ID2 });
  });
});

describe("parseProjectForm", () => {
  it("needs a title and web links only", () => {
    expect(parseProjectForm(form({})).errors.title).toBeTruthy();
    const bad = parseProjectForm(form({ title: "P", repoUrl: "nope", liveUrl: "javascript:1" })).errors;
    expect(bad.repoUrl && bad.liveUrl).toBeTruthy();
    const ok = parseProjectForm(form({ title: "P", technologies: "Python\nDocker", repoUrl: "https://g.test/r", programId: "bad" }));
    expect(ok.value.technologies).toEqual(["Python", "Docker"]);
    expect(ok.errors.programId).toBeTruthy();
  });
});
