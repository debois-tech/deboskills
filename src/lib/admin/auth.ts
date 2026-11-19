import "server-only";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";

export const ROLES = ["super_admin", "content_manager", "program_manager", "lead_manager"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin", content_manager: "Content Manager", program_manager: "Program Manager", lead_manager: "Lead Manager",
};

/** Who may open each area. The database enforces the same rules through Row Level Security; this is the friendly front door. */
export const ACCESS = {
  overview: ROLES,
  programsView: ROLES,
  programsWrite: ["super_admin", "program_manager"],
  programsPublish: ["super_admin", "program_manager", "content_manager"],
  faqs: ["super_admin", "program_manager", "content_manager"],
  leads: ["super_admin", "lead_manager"],
  team: ["super_admin"],
} as const satisfies Record<string, readonly Role[]>;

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
