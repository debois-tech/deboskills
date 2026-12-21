import { describe, expect, it } from "vitest";
import { cityOnly, searcher, searchIndex, type StudentRow } from "./student-search";

const row: StudentRow = {
  id: "1", name: "Priya Déshmukh", email: "priya.d@example.com", phone: "+91 98765 43210", city: "Pune", state: "Maharashtra", active: true,
  interests: ["Data Science"], access: ["Full Stack Web", "Ticket: AI Summit"],
};
const found = (q: string, r = row) => searcher(q)(searchIndex(r));

describe("student search", () => {
  it("matches any field, ignoring case and accents, with words in any order", () => {
    for (const q of ["", "PRIYA", "deshmukh", "déshmukh priya", "pune data", "summit maharashtra", "priya.d@ex", "full stack"]) expect(found(q), q).toBe(true);
    expect(found("priya mumbai")).toBe(false);
  });

  it("forgives one typo in words of four or more characters only", () => {
    for (const q of ["priua", "pirya", "prya", "priyaa", "deshmuk", "scince", "sumit"]) expect(found(q), q).toBe(true);
    for (const q of ["pxyua", "puq", "zzzz"]) expect(found(q), q).toBe(false);
  });

  it("finds phone numbers however they are typed", () => {
    for (const q of ["9876543210", "98765 43210", "+91 98765-43210", "+919876543210", "919876543210", "09876543210", "priya 43210"]) expect(found(q), q).toBe(true);
    expect(found("+91 98765 43210", { ...row, phone: "9876543210" })).toBe(true);
    expect(found("9876543211")).toBe(false);
  });

  it("keeps only the city", () => {
    expect(cityOnly("Pune, Maharashtra, India")).toBe("Pune");
    expect(cityOnly("  ")).toBe("");
  });
});
