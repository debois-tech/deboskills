import { redirect } from "next/navigation";
import { AuthForm } from "../AuthForm";
import { getAdmin as getUser } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { getTags } from "@/lib/data/public";
import { safeNext } from "@/lib/student/next";

export const metadata = { title: "Create an account" };
export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (supabaseConfigured()) {
    const user = await getUser();
    if (user?.isActive) redirect(next ?? (user.role === "admin" ? "/admin" : "/account"));
  }
  return <AuthForm mode="signup" tags={await getTags()} next={next} />;
}
