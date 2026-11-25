import Link from "next/link";
import { notFound } from "next/navigation";
import { APPLICATION_STATUS_LABEL, AdminTitle, Notice, adminButton, adminButtonQuiet, adminField, adminLabel, dateTime } from "@/components/admin/ui";
import { ACCESS, LEAD_OWNER_ROLES, requireRole, ROLE_LABEL } from "@/lib/admin/auth";
import { APPLICATION_STATUS_VALUES } from "@/lib/admin/applications-query";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteInternshipApplication, deleteResume, updateInternshipApplication } from "../actions";

export const metadata = { title: "Internship application" };
type App = {
  id: string; name: string; phone: string; email: string; college: string; education: string; skills: string; resume_path: string; linkedin_url: string; github_url: string;
  message: string; status: string; assigned_to: string | null; source: string; utm_source: string; utm_medium: string; utm_campaign: string; utm_term: string; utm_content: string;
  consented_at: string; created_at: string; internship_title: string; internships: { title: string } | null;
};

export default async function InternshipApplicationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.internshipApplications);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await serverClient();
  const [app, team] = await Promise.all([
    supabase.from("internship_applications").select("*, internships(title)").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("id, full_name, email, role").eq("is_active", true).in("role", [...LEAD_OWNER_ROLES]).order("full_name"),
  ]);
  if (!app.data) notFound();
  const a = app.data as unknown as App;
  const utm = [["source", a.utm_source], ["medium", a.utm_medium], ["campaign", a.utm_campaign], ["term", a.utm_term], ["content", a.utm_content]].filter(([, v]) => v);
  const rows: [string, string][] = [
    ["Internship", a.internships?.title || a.internship_title], ["College", a.college], ["Education", a.education], ["Skills", a.skills],
    ["Applied", dateTime(a.created_at)], ["Consent to be contacted", `Given ${dateTime(a.consented_at)}`], ["Came from", a.source || "Unknown"],
    ...utm.map(([k, v]) => [`Campaign ${k}`, v] as [string, string]),
  ];
  const linkRows: [string, string][] = [["LinkedIn", a.linkedin_url], ["GitHub or portfolio", a.github_url]];

  return (
    <>
      <AdminTitle title={a.name} lead={`Internship application ${a.id}`} actions={<Link href="/admin/internship-applications" className="text-sm font-semibold underline underline-offset-4">Back to internship applications</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid gap-12 xl:grid-cols-2">
        <div className="space-y-12">
          <section aria-labelledby="details">
            <h2 id="details" className="text-xl font-extrabold">Details</h2>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {([["Phone", a.phone, `tel:${a.phone.replace(/[^\d+]/g, "")}`], ["Email", a.email, `mailto:${a.email}`]] as const).map(([k, v, href]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">{k}</dt><dd><a href={href} className="font-semibold underline underline-offset-4">{v}</a></dd></div>
              ))}
              {rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">{k}</dt><dd className="break-all text-right">{v}</dd></div>)}
              {linkRows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">{k}</dt><dd className="break-all text-right"><a href={v} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">{v}<span className="sr-only"> (opens in a new tab)</span></a></dd></div>)}
            </dl>
            {a.message && <><h3 className="mt-8 text-sm font-semibold text-muted">Message</h3><p className="mt-2 whitespace-pre-line">{a.message}</p></>}
          </section>
          <section aria-labelledby="resume">
            <h2 id="resume" className="text-xl font-extrabold">Resume</h2>
            {a.resume_path ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <a href={`/admin/internship-applications/${a.id}/resume`} target="_blank" rel="noopener noreferrer" className={adminButton}>Open resume<span className="sr-only"> (opens in a new tab)</span></a>
                <form action={deleteResume}><input type="hidden" name="id" value={a.id} /><button type="submit" className={adminButtonQuiet}>Delete resume file</button></form>
              </div>
            ) : <p className="mt-4 text-muted">No resume on file.</p>}
            <p className="mt-3 max-w-xl text-sm text-muted">The link opens for about a minute and each opening is recorded. Resume files are kept until you delete them.</p>
          </section>
        </div>
        <div className="space-y-12">
          <section aria-labelledby="manage">
            <h2 id="manage" className="text-xl font-extrabold">Status and owner</h2>
            <form action={updateInternshipApplication} className="mt-4 grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="id" value={a.id} />
              <div><label htmlFor="status" className={adminLabel}>Status</label>
                <select id="status" name="status" defaultValue={a.status} className={adminField}>{APPLICATION_STATUS_VALUES.map((s) => <option key={s} value={s}>{APPLICATION_STATUS_LABEL[s]}</option>)}</select></div>
              <div><label htmlFor="assignedTo" className={adminLabel}>Owner</label>
                <select id="assignedTo" name="assignedTo" defaultValue={a.assigned_to ?? ""} className={adminField}><option value="">Unassigned</option>
                  {(team.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email} ({ROLE_LABEL[p.role as keyof typeof ROLE_LABEL]})</option>)}</select></div>
              <div className="sm:col-span-2"><button type="submit" className={adminButton}>Save</button></div>
            </form>
          </section>
          <section aria-labelledby="danger" className="border-t-2 border-error pt-6">
            <h2 id="danger" className="text-xl font-extrabold text-error">Delete this application</h2>
            <p className="mt-2 max-w-xl text-muted">Removes the application and its resume file, for example after a privacy request. It cannot be undone.</p>
            <form action={deleteInternshipApplication} className="mt-4">
              <input type="hidden" name="id" value={a.id} />
              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
              <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">Delete application</button>
            </form>
          </section>
        </div>
      </div>
      <div className="h-16" />
    </>
  );
}
