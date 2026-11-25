import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCESS } from "./access";

const sql = readFileSync(new URL("../../../prisma/appendix.sql", import.meta.url), "utf8");

/** The role list a SQL helper checks, read straight from prisma/appendix.sql. */
function sqlRoles(fn: string): string[] {
  const m = new RegExp(`function public\\.${fn}\\(\\) returns boolean language sql stable as \\$\\$ select coalesce\\(public\\.app_role\\(\\) (?:in \\(([^)]*)\\)|= '(\\w+)'), false\\)`).exec(sql);
  if (!m) throw new Error(`${fn} not found in appendix.sql`);
  return (m[1] ?? `'${m[2]}'`).split(",").map((r) => r.trim().replace(/'/g, "")).sort();
}
const sorted = (r: readonly string[]) => [...r].sort();

describe("ACCESS (TypeScript) matches the SQL role helpers (database)", () => {
  it("content roles", () => {
    for (const key of ["programsWrite", "programsPublish", "categories", "batches", "providers", "certifications", "faqs", "internships", "mentors", "stories", "studentProjects", "homepage", "navigation", "pages", "seo"] as const)
      expect(sorted(ACCESS[key]), key).toEqual(sqlRoles("can_edit_content"));
  });
  it("media roles", () => expect(sorted(ACCESS.media)).toEqual(sqlRoles("can_use_media")));
  it("who sees and reassigns every lead", () => {
    expect(sorted(ACCESS.leadsAssign)).toEqual(sqlRoles("can_see_all_leads"));
    expect(sorted(ACCESS.leadsExport)).toEqual(sqlRoles("can_see_all_leads"));
    expect(sorted(ACCESS.internshipApplications)).toEqual(sqlRoles("can_see_all_leads"));
    expect(sorted(ACCESS.applicationsAssign)).toEqual(sqlRoles("can_see_all_leads"));
    expect(sorted(ACCESS.applicationsExport)).toEqual(sqlRoles("can_see_all_leads"));
  });
  it("event roles", () => {
    expect(sorted(ACCESS.events)).toEqual(sqlRoles("can_manage_events"));
    expect(sorted(ACCESS.eventRegistrations)).toEqual(sqlRoles("can_manage_events"));
  });
  it("Super Admin only", () => { for (const key of ["users", "settings", "integrations", "forms", "activityLogs"] as const) expect(sorted(ACCESS[key]), key).toEqual(sqlRoles("is_super_admin")); });
});
