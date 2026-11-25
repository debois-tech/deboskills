"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { allow } from "@/lib/submissions/limit";
import { clientIp } from "@/lib/request";
import { supabaseConfigured } from "@/lib/data/mode";
import { serverClient } from "@/lib/supabase/server";

export type LoginState = { error?: string } | undefined;

export async function signIn(_prev: LoginState, fd: FormData): Promise<LoginState> {
  if (!supabaseConfigured()) return { error: "The admin is not connected to a database yet." };
  const ip = clientIp({ headers: await headers() } as Request);
  if (!(await allow(`login:${ip}`, 10))) return { error: "Too many attempts. Wait a few minutes and try again." };

  const email = String(fd.get("email") ?? "").trim().slice(0, 254), password = String(fd.get("password") ?? "").slice(0, 200);
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // One message for every failure, so the form never reveals which emails have accounts.
  if (error || !data.user) return { error: "That email and password do not match." };

  const { data: profile } = await supabase.from("profiles").select("is_active").eq("id", data.user.id).maybeSingle();
  if (!profile?.is_active) {
    await supabase.auth.signOut();
    return { error: "Your account is not active yet. Ask a Super Admin to activate it." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
