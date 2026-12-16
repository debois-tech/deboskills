import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { adminButtonQuiet } from "@/components/admin/ui";
import { Logo } from "@/components/Logo";
import { can, requireRole, ROLE_LABEL, ADMIN } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { signOut } from "@/app/(auth)/actions";

// Every admin page reads the session cookie, so nothing here is ever cached or prerendered.
export const dynamic = "force-dynamic";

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
  const items = [
    { href: "/admin", label: "Overview", ok: true },
    { href: "/admin/programs", label: "Programs", ok: can(admin, "programsView") },
    { href: "/admin/batches", label: "Batches", ok: can(admin, "batches") },
    { href: "/admin/certifications", label: "Certifications", ok: can(admin, "certifications") },
    { href: "/admin/certification-providers", label: "Providers", ok: can(admin, "providers") },
    { href: "/admin/internships", label: "Internships", ok: can(admin, "internships") },
    { href: "/admin/events", label: "Events", ok: can(admin, "events") },
    { href: "/admin/event-registrations", label: "Event registrations", ok: can(admin, "eventRegistrations") },
    { href: "/admin/mentors", label: "Mentors", ok: can(admin, "mentors") },
    { href: "/admin/testimonials", label: "Student stories", ok: can(admin, "stories") },
    { href: "/admin/projects", label: "Student projects", ok: can(admin, "studentProjects") },
    { href: "/admin/homepage", label: "Homepage", ok: can(admin, "homepage") },
    { href: "/admin/navigation", label: "Navigation", ok: can(admin, "navigation") },
    { href: "/admin/pages", label: "Pages", ok: can(admin, "pages") },
    { href: "/admin/seo", label: "SEO", ok: can(admin, "seo") },
    { href: "/admin/forms", label: "Forms", ok: can(admin, "forms") },
    { href: "/admin/categories", label: "Categories", ok: can(admin, "categories") },
    { href: "/admin/faqs", label: "FAQs", ok: can(admin, "faqs") },
    { href: "/admin/media", label: "Media", ok: can(admin, "media") },
    { href: "/admin/applications", label: "Applications", ok: can(admin, "applications") },
    { href: "/admin/internship-applications", label: "Internship applications", ok: can(admin, "internshipApplications") },
    { href: "/admin/leads", label: "Leads", ok: can(admin, "leads") },
    { href: "/admin/certification-enquiries", label: "Certification enquiries", ok: can(admin, "certEnquiries") },
    { href: "/admin/settings", label: "Settings", ok: can(admin, "settings") },
    { href: "/admin/integrations", label: "Integrations", ok: can(admin, "integrations") },
    { href: "/admin/activity-logs", label: "Activity log", ok: can(admin, "activityLogs") },
    { href: "/admin/users", label: "Users", ok: can(admin, "users") },
  ].filter((i) => i.ok);

  return (
    <div className="admin-shell md:grid md:min-h-dvh md:grid-cols-[250px_1fr]">
      <aside className="flex flex-col gap-4 border-b border-line p-4 md:sticky md:top-0 md:h-dvh md:overflow-hidden md:border-b-0 md:border-r md:p-5">
        <div className="flex items-center justify-between gap-3 md:block">
          <Link href="/admin" className="inline-flex min-h-11 items-center" aria-label="DeboSkills admin, overview"><Logo /></Link>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted md:mt-3">Admin</p>
        </div>
        <AdminNav items={items} />
        <div className="mt-auto hidden border-t border-line pt-4 md:block">
          <p className="truncate text-sm font-semibold">{admin.fullName || admin.email}</p>
          <p className="text-sm text-muted">{ROLE_LABEL[admin.role]}</p>
          <form action={signOut} className="mt-3"><button type="submit" className={adminButtonQuiet}>Sign out</button></form>
          <p className="mt-4 text-sm"><Link href="/" className="text-muted underline underline-offset-4 hover:text-ink">View website</Link></p>
        </div>
        <form action={signOut} className="md:hidden"><button type="submit" className={adminButtonQuiet}>Sign out ({ROLE_LABEL[admin.role]})</button></form>
      </aside>
      <main id="main" className="min-w-0 p-5 pb-0 sm:p-8 sm:pb-0">{children}</main>
    </div>
  );
}
