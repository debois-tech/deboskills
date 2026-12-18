"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SITE } from "@/content/site";
import { supabaseConfigured } from "@/lib/data/mode";
import { getTags } from "@/lib/data/public";
import { isUuid } from "@/lib/ids";
import { AFTER_AUTH, safeNext } from "@/lib/student/next";
import { clientIp } from "@/lib/request";
import { isEmail, normalisePhone } from "@/lib/submissions/fields";
import { allow } from "@/lib/submissions/limit";
import { serverClient } from "@/lib/supabase/server";

/** `values` puts what was typed back into the form after a failed try (React resets forms after an action). Passwords are never echoed. */
export type AuthState = { error?: string; notice?: string; values?: Record<string, string> } | undefined;

const text = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max);
const ip = async () => clientIp({ headers: await headers() } as Request);

/** One login for both roles: an admin lands in /admin, a student in /account. */
export async function signIn(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const email = text(fd, "email", 254), password = String(fd.get("password") ?? "");
  const values = { email };
  if (!supabaseConfigured()) return { error: "Accounts are not connected to a database yet.", values };
  if (!(await allow(`login:${await ip()}`, 10))) return { error: "Too many attempts. Wait a few minutes and try again.", values };
  if (!email || !password) return { error: "Enter your email and password.", values };

  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === "email_not_confirmed") return { error: "Confirm your email first: open the link we sent you, then log in.", values };
  // One message for every other failure, so the form does not reveal which emails have accounts.
  if (error || !data.user) return { error: "That email and password do not match.", values };

  const { data: profile } = await supabase.from("profiles").select("role, is_active").eq("id", data.user.id).maybeSingle();
  if (!profile?.is_active) {
    await supabase.auth.signOut();
    return { error: "This account has been deactivated. Contact us if you think that is a mistake.", values };
  }
  redirect(safeNext(fd.get("next")) ?? (profile.role === "admin" ? "/admin" : "/account"));
}

export async function signUp(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const name = text(fd, "name", 120), phone = text(fd, "phone", 20), email = text(fd, "email", 254);
  const password = String(fd.get("password") ?? ""), confirm = String(fd.get("confirmPassword") ?? "");
  const values = { name, phone, email };
  if (!supabaseConfigured()) return { error: "Accounts are not connected to a database yet.", values };
  if (!name) return { error: "Enter your name.", values };
  if (phone && normalisePhone(phone).length < 10) return { error: "Enter a valid phone number, or leave it empty.", values };
  if (!isEmail(email)) return { error: "Enter a valid email address.", values };
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) return { error: "Use a password of 8 to 72 characters.", values };
  if (password !== confirm) return { error: "The two passwords do not match.", values };
  const tags = await getTags();
  const interests = [...new Set(fd.getAll("interest_ids").map(String).filter((id) => isUuid(id) && tags.some((t) => t.id === id)))];
  if (interests.length < Math.min(3, tags.length)) return { error: "Pick at least three interests.", values };
  if (!(await allow(`signup:${await ip()}`, 5))) return { error: "Too many attempts. Wait a few minutes and try again.", values };

  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { full_name: name, phone, interest_ids: interests }, emailRedirectTo: `${SITE.url}/auth/callback` },
  });
  if (error?.code === "weak_password") return { error: "That password is too easy to guess. Choose a longer one.", values };
  if (error) {
    console.error("signUp", error.code, error.message);
    return { error: "We could not create the account. If you already have one, log in instead.", values };
  }
  const next = safeNext(fd.get("next"));
  if (data.session) redirect(next ?? "/account"); // email confirmation is switched off in Supabase
  // Read back by /auth/callback when they open the confirmation link in this browser.
  if (next) (await cookies()).set(AFTER_AUTH, next, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 86400 });
  return { notice: `Check ${email} for a link to confirm your account.` };
}

export async function signOut() {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  redirect("/login");
}
