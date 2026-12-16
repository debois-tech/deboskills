import { redirect } from "next/navigation";
import { AuthForm } from "../AuthForm";
import { getAdmin as getUser } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";

export const metadata = { title: "Log in" };
export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  inactive: "This account has been deactivated. Contact us if you think that is a mistake.",
  link: "That link did not work here. If you already confirmed your email, log in below.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error = "" } = await searchParams;
  if (supabaseConfigured()) {
    const user = await getUser();
    if (user?.isActive) redirect(user.role === "admin" ? "/admin" : "/account");
  }
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">Sign in.</h1>
      {MESSAGES[error] && <p role="alert" className="mt-6 rounded-[var(--radius)] border border-line-strong p-4">{MESSAGES[error]}</p>}
      <AuthForm mode="login" />
    </>
  );
}
