import Link from "next/link";
import { DetailsGuard } from "@/components/admin/FoldControls";
import { AdminNav } from "@/components/admin/AdminNav";
import { adminButtonQuiet } from "@/components/admin/ui";
import { Logo } from "@/components/Logo";
import { ResetMe } from "@/components/bento/ResetMe";
import { requireRole, ADMIN } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { signOut } from "@/app/(auth)/actions";

// Every admin page reads the session cookie, so nothing here is ever cached or prerendered.
export const dynamic = "force-dynamic";

// The rest of the admin screens (homepage, media, settings and so on) are one click further, under Site content.
const ITEMS = [
  ["/admin", "Dashboard"], ["/admin/programs", "Programs"], ["/admin/events", "Events"], ["/admin/certifications", "Certifications"], ["/admin/mentors", "Mentors"],
  ["/admin/tags", "Tags"], ["/admin/students", "Students"], ["/admin/payments", "Payments"], ["/admin/leads", "Enquiries"], ["/admin/users", "Users and roles"], ["/admin/site", "Site content"],
].map(([href, label]) => ({ href, label }));

export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured()) {
    return (
      <main id="main" className="container-x max-w-xl py-24">
        <h1 className="display text-4xl">Admin is not connected yet.</h1>
        <p className="mt-4 text-muted">Add the Supabase variables from <code className="font-mono">.env.example</code>, run <code className="font-mono">schema.sql</code>, and restart the server.</p>
      </main>
    );
  }
  const admin = await requireRole(ADMIN);
  return (
    <div className="admin-shell md:grid md:min-h-dvh md:grid-cols-[224px_minmax(0,1fr)]">
      <aside className="relative flex flex-col gap-4 border-b border-line p-3 md:sticky md:top-0 md:h-dvh md:overflow-hidden md:border-b-0 md:border-r md:px-3 md:py-4">
        <Link href="/admin" className="inline-flex min-h-11 items-center self-start md:px-2" aria-label="DeboSkills admin, dashboard"><Logo /></Link>
        <AdminNav items={ITEMS}>
          <div className="flex gap-2 md:mt-auto md:w-full md:flex-col md:border-t md:border-line md:pt-3">
            <form action={signOut} className="md:w-full"><button type="submit" title={admin.fullName || admin.email} className={`${adminButtonQuiet} !px-2 !text-xs md:w-full`}>Sign out</button></form>
            <Link href="/" className="inline-flex min-h-11 items-center justify-center text-xs text-muted underline underline-offset-4 hover:text-ink">Website</Link>
          </div>
        </AdminNav>
      </aside>
      <main id="main" className="min-w-0 p-5 pb-0 sm:p-8 sm:pb-0"><ResetMe /><DetailsGuard /><div className="admin-page mx-auto w-full">{children}</div></main>
    </div>
  );
}
