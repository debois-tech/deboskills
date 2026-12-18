import { redirect } from "next/navigation";
import { AuthForm } from "../AuthForm";
import { getAdmin as getUser } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { safeNext } from "@/lib/student/next";

export const metadata = { title: "Log in" };
export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  inactive: "This account has been deactivated. Contact us if you think that is a mistake.",
  link: "That link did not work here. If you already confirmed your email, log in below.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error = "", ...query } = await searchParams;
  const next = safeNext(query.next);
  if (supabaseConfigured()) {
    const user = await getUser();
    if (user?.isActive) redirect(next ?? (user.role === "admin" ? "/admin" : "/account"));
  }
  return <AuthForm mode="login" message={MESSAGES[error]} next={next} />;
}
