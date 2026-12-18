/**
 * Who may do what. Pure (no server imports) so tests can read it. The SQL helpers in prisma/appendix.sql (can_edit_content, can_use_media,
 * can_see_all_leads, is_super_admin) must list the same roles; src/lib/admin/access.test.ts compares them.
 */
export const ROLES = ["admin", "student"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", student: "Student" };

/** Everything under /admin. Students get none of it. */
export const ADMIN = ["admin"] as const;

/** Who may open each area. The database enforces the same rules through Row Level Security; this is the friendly front door. */
export const ACCESS = {
  programsView: ADMIN,
  programsWrite: ADMIN,
  programsPublish: ADMIN,
  categories: ADMIN,
  batches: ADMIN,
  providers: ADMIN,
  certifications: ADMIN,
  events: ADMIN,
  eventRegistrations: ADMIN,
  internships: ADMIN,
  mentors: ADMIN,
  homepage: ADMIN,
  navigation: ADMIN,
  pages: ADMIN,
  seo: ADMIN,
  settings: ADMIN,
  integrations: ADMIN,
  forms: ADMIN,
  activityLogs: ADMIN,
  stories: ADMIN,
  studentProjects: ADMIN,
  internshipApplications: ADMIN,
  certEnquiries: ADMIN,
  media: ADMIN,
  faqs: ADMIN,
  leads: ADMIN,
  applications: ADMIN,
  applicationsAssign: ADMIN,
  applicationsExport: ADMIN,
  leadsAssign: ADMIN,
  leadsExport: ADMIN,
  users: ADMIN,
} as const satisfies Record<string, readonly Role[]>;

/** Admins who can own a lead (shown in the "Assigned to" list). */
export const LEAD_OWNER_ROLES = ADMIN;

/** True when this admin's role is allowed for an ACCESS key. */
export const can = (admin: { role: Role }, key: keyof typeof ACCESS) => (ACCESS[key] as readonly string[]).includes(admin.role);
