import "server-only";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";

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
  media: ["super_admin", "content_manager", "event_manager"],
  faqs: ["super_admin", "content_manager"],
  leads: ["super_admin", "admissions_manager", "counsellor"],
  leadsAssign: ["super_admin", "admissions_manager"],
  leadsExport: ["super_admin", "admissions_manager"],
  users: ["super_admin"],
} as const satisfies Record<string, readonly Role[]>;

/** Admins who can own a lead (shown in the "Assigned to" list). */
export const LEAD_OWNER_ROLES = ["super_admin", "admissions_manager", "counsellor"] as const;

/** True when this admin's role is allowed for an ACCESS key. */
export const can = (admin: { role: Role }, key: keyof typeof ACCESS) => (ACCESS[key] as readonly string[]).includes(admin.role);

export type Admin = { userId: string; email: string; fullName: string; role: Role; isActive: boolean };

/** The signed-in admin, or null. Uses getUser(), which re-validates the session with Supabase instead of trusting the cookie. */
export async function getAdmin(): Promise<Admin | null> {
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from("profiles").select("full_name, role, is_active").eq("id", user.id).maybeSingle();
  if (!p) return null;
  return { userId: user.id, email: user.email ?? "", fullName: p.full_name ?? "", role: p.role as Role, isActive: p.is_active === true };
}

/** Call at the top of every admin page AND every server action. Redirects instead of throwing so the visitor always lands somewhere sensible. */
export async function requireRole(allowed: readonly Role[]): Promise<Admin> {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  if (!a.isActive) redirect("/admin/login?error=inactive");
  if (!allowed.includes(a.role)) redirect("/admin?denied=1");
  return a;
}
