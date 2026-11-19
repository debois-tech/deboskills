import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { getAdmin } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (supabaseConfigured() && (await getAdmin())?.isActive) redirect("/admin");
  return (
    <main id="main" className="container-x flex min-h-dvh max-w-md flex-col justify-center py-16">
      <h1 className="display text-4xl sm:text-5xl">Admin sign in.</h1>
      {!supabaseConfigured() ? (
        <p role="status" className="mt-6 rounded-[var(--radius)] border border-line-strong p-4 text-muted">
          The admin is not connected to a database yet. Add the Supabase variables from <code className="font-mono">.env.example</code> and restart.
        </p>
      ) : (
        <>
          {error === "inactive" && <p role="alert" className="mt-6 rounded-[var(--radius)] border border-error bg-[var(--error-bg)] p-4 text-error">Your account is not active yet. Ask a Super Admin to activate it.</p>}
          <LoginForm />
        </>
      )}
    </main>
  );
}
