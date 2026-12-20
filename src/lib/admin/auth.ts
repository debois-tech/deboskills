import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { serverClient } from "@/lib/supabase/server";
import { ROLES, type Role } from "./access";
export * from "./access";

export type Admin = { userId: string; email: string; fullName: string; role: Role; isActive: boolean };

/** The signed-in user with their profile (admin OR student), or null. Never treat non-null as "is an admin": use requireRole or can(). Uses getUser(), which re-validates the session with Supabase instead of trusting the cookie. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from("profiles").select("full_name, role, is_active").eq("id", user.id).maybeSingle();
  // An unknown role (code deployed ahead of its migration) counts as signed out, so nobody is bounced in a loop.
  if (!p || !(ROLES as readonly string[]).includes(p.role)) return null;
  return { userId: user.id, email: user.email ?? "", fullName: p.full_name ?? "", role: p.role as Role, isActive: p.is_active === true };
});

/** Call at the top of every admin page AND every server action. Redirects instead of throwing so the visitor always lands somewhere sensible. */
export async function requireRole(allowed: readonly Role[]): Promise<Admin> {
  const a = await getAdmin();
  if (!a) redirect("/login");
  if (!a.isActive) redirect("/login?error=inactive");
  if (!allowed.includes(a.role)) redirect(a.role === "admin" ? "/admin?denied=1" : "/account");
  return a;
}
