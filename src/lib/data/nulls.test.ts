import { describe, expect, it } from "vitest";
import { storedLessons, storedLinks, toLesson } from "@/lib/lessons";
import { rowToCertification, rowToEvent, rowToInternship, rowToMentor, rowToProfile, rowToProgram } from "./map";

/** A row as an old or half-filled record arrives: every listed column and embed is null. */
const nulls = (keys: string) => Object.fromEntries(keys.split(" ").map((k) => [k, null]));
const common = "id slug title summary description status seo_title seo_description faqs";

describe("all-null rows", () => {
  it("program", () => {
    const p = rowToProgram(nulls(`${common} overview outcomes tools projects lesson_titles tag_ids fee_amount discounted_fee_amount registration_deadline program_categories program_modules batches program_certifications`));
    expect(p).toMatchObject({ outcomes: [], tools: [], projects: [], lessonTitles: [], tagIds: [], modules: [], batches: [], faqs: [], certifications: [], category: "", feeAmount: null, discountedFeeAmount: null, registrationDeadline: null, mode: null });
  });
  it("event", () => {
    const e = rowToEvent(nulls(`${common} venue starts_at ends_at agenda price capacity tag_ids event_speakers event_resources`));
    expect(e).toMatchObject({ agenda: [], tagIds: [], speakers: [], resources: [], startsAt: null, endsAt: null, price: null, capacity: null, venue: "" });
  });
  it("certification", () => {
    const c = rowToCertification(nulls(`${common} name skills exam_domains tag_ids price certification_providers program_categories program_certifications`));
    expect(c).toMatchObject({ provider: null, skills: [], examDomains: [], tagIds: [], programs: [], price: null });
  });
  it("internship", () => {
    const i = rowToInternship(nulls(`${common} responsibilities skills projects outcomes application_deadline eligibility`));
    expect(i).toMatchObject({ responsibilities: [], skills: [], projects: [], outcomes: [], applicationDeadline: null, eligibility: "" });
  });
  it("mentor", () => {
    const m = rowToMentor(nulls("id name expertise linkedin_url github_url website_url photo_path program_mentors status"));
    expect(m).toMatchObject({ expertise: [], programs: [], programIds: [], linkedinUrl: "", photoPath: "" });
  });
  it("profile, with or without a row", () => {
    const empty = { phone: "", city: "", state: "", country: "", interestIds: [] };
    expect(rowToProfile(nulls("phone city state country interest_ids"))).toEqual(empty);
    expect(rowToProfile(null)).toEqual(empty);
  });
  it("lesson and link jsonb", () => {
    expect([storedLessons(null), storedLessons({}), storedLinks(null)]).toEqual([[], [], []]);
    expect(storedLessons([null, "x", nulls("id title type video_url body section preview")]).map(toLesson))
      .toEqual([{ id: "", title: "Untitled lesson", type: "video", video_url: "", body: "", section: "", preview: false }]);
    expect(storedLinks([null, nulls("title url")])).toEqual([{ title: "", url: "" }]);
  });
  it("drops blank entries from text lists", () => {
    expect(rowToProgram({ outcomes: ["", "  ", "Ship it", null] }).outcomes).toEqual(["Ship it"]);
  });
});
