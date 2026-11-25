import "server-only";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { type Role } from "./access";
export * from "./access";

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
