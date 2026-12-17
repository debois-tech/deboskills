import Link from "next/link";
import { notFound } from "next/navigation";
import { APPLICATION_STATUS_LABEL, AdminTitle, Notice, adminButton, adminField, adminLabel, dateTime } from "@/components/admin/ui";
import { ACCESS, LEAD_OWNER_ROLES, can, requireRole, ROLE_LABEL } from "@/lib/admin/auth";
import { APPLICATION_STATUS_VALUES } from "@/lib/admin/applications-query";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { addApplicationNote, updateApplication } from "../actions";

export const metadata = { title: "Application" };

type App = {
  id: string; name: string; phone: string; email: string; college: string; education: string; message: string; status: string; assigned_to: string | null;
  source: string; utm_source: string; utm_medium: string; utm_campaign: string; utm_term: string; utm_content: string; consented_at: string; created_at: string;
  program_title: string; batch_code: string; lead_id: string | null; programs: { title: string } | null; batches: { code: string } | null;
};
type Event = { id: string; kind: string; detail: string; created_at: string; actor: { full_name: string } | null };

export default async function ApplicationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireRole(ACCESS.applications);
  const canAssign = can(admin, "applicationsAssign");
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await serverClient();
  const [app, events, team] = await Promise.all([
    supabase.from("applications").select("*, programs(title), batches(code)").eq("id", id).maybeSingle(),
    supabase.from("application_events").select("id, kind, detail, created_at, actor:profiles!actor_id(full_name)").eq("application_id", id).order("created_at", { ascending: false }),
    canAssign ? supabase.from("profiles").select("id, full_name, email, role").eq("is_active", true).in("role", [...LEAD_OWNER_ROLES]).order("full_name") : Promise.resolve({ data: [] }),
  ]);
  if (!app.data) notFound();
  const a = app.data as unknown as App;
  const utm = [["Source", a.utm_source], ["Medium", a.utm_medium], ["Campaign", a.utm_campaign], ["Term", a.utm_term], ["Content", a.utm_content]].filter(([, v]) => v);
  const rows: [string, string][] = [
    ["Program", a.programs?.title || a.program_title || "None chosen"], ["Preferred batch", a.batches?.code || a.batch_code || "None chosen"],
    ["College or organisation", a.college], ["Education", a.education], ["Applied", dateTime(a.created_at)], ["Consent to be contacted", `Given ${dateTime(a.consented_at)}`], ["Came from", a.source || "Unknown"],
    ...utm.map(([k, v]) => [`Campaign ${k.toLowerCase()}`, v] as [string, string]),
  ];

  return (
    <>
      <AdminTitle title={a.name} lead={`Application ${a.id}`} actions={<>
        {a.lead_id && can(admin, "leads") && <Link href={`/admin/leads/${a.lead_id}`} className="text-sm font-semibold underline underline-offset-4">Open the enquiry</Link>}
        <Link href="/admin/applications" className="text-sm font-semibold underline underline-offset-4">Back to applications</Link>
      </>} />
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
            </dl>
            {a.message && <><h3 className="mt-8 text-sm font-semibold text-muted">Message</h3><p className="mt-2 whitespace-pre-line">{a.message}</p></>}
          </section>

          <section aria-labelledby="manage">
            <h2 id="manage" className="text-xl font-extrabold">Status and counsellor</h2>
            <form action={updateApplication} className="mt-4 grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="id" value={a.id} />
              <div><label htmlFor="status" className={adminLabel}>Status</label>
                <select key={a.status} id="status" name="status" defaultValue={a.status} className={adminField}>{APPLICATION_STATUS_VALUES.map((s) => <option key={s} value={s}>{APPLICATION_STATUS_LABEL[s]}</option>)}</select></div>
              {canAssign && (
                <div><label htmlFor="assignedTo" className={adminLabel}>Counsellor</label>
                  <select key={a.assigned_to ?? ""} id="assignedTo" name="assignedTo" defaultValue={a.assigned_to ?? ""} className={adminField}>
                    <option value="">Unassigned</option>
                    {a.assigned_to && !(team.data ?? []).some((p) => p.id === a.assigned_to) && <option value={a.assigned_to}>Current owner (no longer an admin)</option>}{(team.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email} ({ROLE_LABEL[p.role as keyof typeof ROLE_LABEL]})</option>)}
                  </select></div>
              )}
              <div className="sm:col-span-2"><button type="submit" className={adminButton}>Save</button></div>
            </form>
          </section>
        </div>

        <div className="space-y-12">
          <section aria-labelledby="notes">
            <h2 id="notes" className="text-xl font-extrabold">Follow-up notes</h2>
            <form action={addApplicationNote} className="mt-4">
              <input type="hidden" name="id" value={a.id} />
              <label htmlFor="body" className={adminLabel}>Add a note</label>
              <textarea id="body" name="body" rows={3} required maxLength={4000} className={adminField} />
              <button type="submit" className={`${adminButton} mt-3`}>Add note</button>
            </form>
          </section>

          <section aria-labelledby="history">
            <h2 id="history" className="text-xl font-extrabold">History</h2>
            {((events.data ?? []) as unknown as Event[]).length === 0 ? <p className="mt-4 text-muted">No changes yet.</p> : (
              <ol className="mt-4 divide-y divide-line border-y border-line">
                {((events.data ?? []) as unknown as Event[]).map((e) => (
                  <li key={e.id} className="py-4">
                    <p className="font-semibold">{e.kind === "note" ? "Note" : e.kind === "status" ? "Status changed" : "Counsellor changed"}</p>
                    <p className="mt-1 whitespace-pre-line">{e.kind === "status" ? e.detail.split(" -> ").map((s) => APPLICATION_STATUS_LABEL[s] ?? s).join(" to ") : e.detail}</p>
                    <p className="mt-1 text-sm text-muted">{e.actor?.full_name || "Team member"}, {dateTime(e.created_at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
      <div className="h-16" />
    </>
  );
}
