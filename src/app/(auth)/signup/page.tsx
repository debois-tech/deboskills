import { redirect } from "next/navigation";
import { AuthForm } from "../AuthForm";
import { getAdmin as getUser } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";

export const metadata = { title: "Create an account" };
export const dynamic = "force-dynamic";

export default async function SignupPage() {
  if (supabaseConfigured()) {
    const user = await getUser();
    if (user?.isActive) redirect(user.role === "admin" ? "/admin" : "/account");
  }
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">Create your account.</h1>
      <AuthForm mode="signup" />
    </>
  );
}
