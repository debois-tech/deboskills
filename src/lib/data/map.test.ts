import { describe, expect, it } from "vitest";
import { rowToMentor, rowToProject, rowToStory } from "./map";

describe("rowToMentor", () => {
  it("keeps only visible programs, sorted by title, and every linked id", () => {
    const m = rowToMentor({ id: "m", name: "Asha", status: "published", expertise: ["Cloud", 5], linkedin_url: "javascript:alert(1)", program_mentors: [
      { program_id: "p2", programs: { slug: "b", title: "Beta" } }, { program_id: "p1", programs: { slug: "a", title: "Alpha" } }, { program_id: "p3", programs: null },
    ] });
    expect(m.programs.map((p) => p.title)).toEqual(["Alpha", "Beta"]);
    expect(m.programIds).toEqual(["p2", "p1", "p3"]);
    expect(m.expertise).toEqual(["Cloud"]);
    expect(m.linkedinUrl).toBe("");
  });
});

describe("rowToStory", () => {
  it("survives a hidden program or batch and re-checks the video link", () => {
    const s = rowToStory({ id: "s", student_name: "Ravi", quote: "Good", video_url: "https://v.test/x", programs: null, batches: null, status: "published" });
    expect(s).toMatchObject({ program: null, batchCode: "", videoUrl: "https://v.test/x", programId: "", batchId: "" });
    expect(rowToStory({ id: "s", student_name: "R", video_url: "ftp://x" }).videoUrl).toBe("");
  });
  it("reads the program and batch labels", () => {
    const s = rowToStory({ id: "s", student_name: "R", programs: { slug: "ai", title: "AI" }, batches: { code: "B1" }, program_id: "p", batch_id: "b" });
    expect([s.program?.slug, s.batchCode, s.programId, s.batchId]).toEqual(["ai", "B1", "p", "b"]);
  });
});

describe("rowToProject", () => {
  it("drops non-web links and reads technologies", () => {
    const p = rowToProject({ id: "x", title: "T", technologies: ["Python"], repo_url: "https://g.test/r", live_url: "javascript:1", programs: null });
    expect([p.repoUrl, p.liveUrl, p.technologies, p.program]).toEqual(["https://g.test/r", "", ["Python"], null]);
  });
});
