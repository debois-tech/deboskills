/**
 * Who may do what. Pure (no server imports) so tests can read it. The SQL helpers in prisma/appendix.sql (can_edit_content, can_use_media,
 * can_see_all_leads, is_super_admin) must list the same roles; src/lib/admin/access.test.ts compares them.
 */
export const ROLES = ["super_admin", "content_manager", "admissions_manager", "counsellor", "event_manager"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin", content_manager: "Content Manager", admissions_manager: "Admissions Manager",
  counsellor: "Counsellor", event_manager: "Event Manager",
};

/** Who may open each area. The database enforces the same rules through Row Level Security; this is the friendly front door.
 *  A Counsellor is listed under `leads` but Row Level Security shows them only the leads assigned to them; they cannot export. */
export const ACCESS = {
  programsView: ["super_admin", "content_manager", "admissions_manager"],
  programsWrite: ["super_admin", "content_manager"],
  programsPublish: ["super_admin", "content_manager"],
  categories: ["super_admin", "content_manager"],
  batches: ["super_admin", "content_manager"],
  providers: ["super_admin", "content_manager"],
  certifications: ["super_admin", "content_manager"],
  events: ["super_admin", "event_manager"],
  eventRegistrations: ["super_admin", "event_manager"],
  internships: ["super_admin", "content_manager"],
  mentors: ["super_admin", "content_manager"],
  homepage: ["super_admin", "content_manager"],
  navigation: ["super_admin", "content_manager"],
  pages: ["super_admin", "content_manager"],
  seo: ["super_admin", "content_manager"],
  settings: ["super_admin"],
  integrations: ["super_admin"],
  forms: ["super_admin"],
  activityLogs: ["super_admin"],
  stories: ["super_admin", "content_manager"],
  studentProjects: ["super_admin", "content_manager"],
  internshipApplications: ["super_admin", "admissions_manager"],
  certEnquiries: ["super_admin", "admissions_manager", "counsellor"],
  media: ["super_admin", "content_manager", "event_manager"],
  faqs: ["super_admin", "content_manager"],
  leads: ["super_admin", "admissions_manager", "counsellor"],
  applications: ["super_admin", "admissions_manager", "counsellor"],
  applicationsAssign: ["super_admin", "admissions_manager"],
  applicationsExport: ["super_admin", "admissions_manager"],
  leadsAssign: ["super_admin", "admissions_manager"],
  leadsExport: ["super_admin", "admissions_manager"],
  users: ["super_admin"],
} as const satisfies Record<string, readonly Role[]>;

/** Admins who can own a lead (shown in the "Assigned to" list). */
export const LEAD_OWNER_ROLES = ["super_admin", "admissions_manager", "counsellor"] as const;

/** True when this admin's role is allowed for an ACCESS key. */
export const can = (admin: { role: Role }, key: keyof typeof ACCESS) => (ACCESS[key] as readonly string[]).includes(admin.role);
