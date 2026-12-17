import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, ENQUIRY_LABEL, LEAD_STATUS_LABEL, Notice, adminButton, adminField, adminLabel, dateTime } from "@/components/admin/ui";
import { ACCESS, can, LEAD_OWNER_ROLES, requireRole, ROLE_LABEL } from "@/lib/admin/auth";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { addNote, updateLead } from "../../actions";

export const metadata = { title: "Enquiry" };

type Lead = {
  id: string; name: string; phone: string; email: string; enquiry_type: string; status: string; assigned_to: string | null; source: string;
  utm_source: string; utm_medium: string; utm_campaign: string; utm_term: string; utm_content: string; consented_at: string | null; created_at: string; program_title: string; certification_name: string; programs: { title: string } | null;
};
type Sub = { id: string; enquiry_type: string; organization: string; message: string; source: string; created_at: string; program_title: string; certification_name: string; programs: { title: string } | null };
type Note = { id: string; body: string; created_at: string; author: { full_name: string } | null };

export default async function LeadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireRole(ACCESS.leads);
  const canAssign = can(admin, "leadsAssign");
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await serverClient();
  const [lead, subs, notes, team] = await Promise.all([
    supabase.from("leads").select("*, programs(title)").eq("id", id).maybeSingle(),
    supabase.from("lead_submissions").select("id, enquiry_type, organization, message, source, created_at, program_title, certification_name, programs(title)").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase.from("lead_notes").select("id, body, created_at, author:profiles!author_id(full_name)").eq("lead_id", id).order("created_at", { ascending: false }),
    canAssign ? supabase.from("profiles").select("id, full_name, email, role").eq("is_active", true).in("role", [...LEAD_OWNER_ROLES]).order("full_name") : Promise.resolve({ data: [] }),
  ]);
  if (!lead.data) notFound();
  const l = lead.data as unknown as Lead;
  const utm = [["Source", l.utm_source], ["Medium", l.utm_medium], ["Campaign", l.utm_campaign], ["Term", l.utm_term], ["Content", l.utm_content]].filter(([, v]) => v);

  return (
    <>
      <AdminTitle title={l.name} lead={`${ENQUIRY_LABEL[l.enquiry_type] ?? l.enquiry_type}${(l.programs?.title || l.program_title) ? ` about ${l.programs?.title || l.program_title}` : ""}${l.certification_name ? `, certification ${l.certification_name}` : ""}`}
        actions={<Link href="/admin/leads" className="text-sm font-semibold underline underline-offset-4">Back to enquiries</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <div className="grid gap-12 xl:grid-cols-[1fr_1fr]">
        <div className="space-y-12">
          <section aria-labelledby="contact">
            <h2 id="contact" className="text-xl font-extrabold">Contact</h2>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {([["Phone", l.phone, `tel:${l.phone.replace(/[^\d+]/g, "")}`], ["Email", l.email, `mailto:${l.email}`]] as const).map(([k, v, href]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">{k}</dt><dd><a href={href} className="font-semibold underline underline-offset-4">{v}</a></dd></div>
              ))}
              <div className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">First enquiry</dt><dd>{dateTime(l.created_at)}</dd></div>
              <div className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">Consent to be contacted</dt><dd>{l.consented_at ? `Given ${dateTime(l.consented_at)}` : "Not recorded"}</dd></div>
              <div className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">Came from</dt><dd className="break-all">{l.source || "Unknown"}</dd></div>
              {utm.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted">Campaign {k.toLowerCase()}</dt><dd className="break-all">{v}</dd></div>)}
            </dl>
          </section>

          <section aria-labelledby="manage">
            <h2 id="manage" className="text-xl font-extrabold">Status and owner</h2>
            <form action={updateLead} className="mt-4 grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="id" value={l.id} />
              <div><label htmlFor="status" className={adminLabel}>Status</label>
                <select key={l.status} id="status" name="status" defaultValue={l.status} className={adminField}>{Object.entries(LEAD_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              {canAssign && (
                <div><label htmlFor="assignedTo" className={adminLabel}>Assigned to</label>
                  <select key={l.assigned_to ?? ""} id="assignedTo" name="assignedTo" defaultValue={l.assigned_to ?? ""} className={adminField}>
                    <option value="">Unassigned</option>
                    {l.assigned_to && !(team.data ?? []).some((p) => p.id === l.assigned_to) && <option value={l.assigned_to}>Current owner (no longer an admin)</option>}{(team.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email} ({ROLE_LABEL[p.role as keyof typeof ROLE_LABEL]})</option>)}
                  </select></div>
              )}
              <div className="sm:col-span-2"><button type="submit" className={adminButton}>Save</button></div>
            </form>
          </section>
        </div>

        <div className="space-y-12">
          <section id="notes" aria-labelledby="notes-h">
            <h2 id="notes-h" className="text-xl font-extrabold">Follow-up notes</h2>
            <form action={addNote} className="mt-4">
              <input type="hidden" name="id" value={l.id} />
              <label htmlFor="body" className={adminLabel}>Add a note</label>
              <textarea id="body" name="body" rows={3} required maxLength={4000} className={adminField} />
              <button type="submit" className={`${adminButton} mt-3`}>Add note</button>
            </form>
            {((notes.data ?? []) as unknown as Note[]).length === 0 ? <p className="mt-6 text-muted">No notes yet.</p> : (
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {((notes.data ?? []) as unknown as Note[]).map((n) => (
                  <li key={n.id} className="py-4"><p className="whitespace-pre-line">{n.body}</p><p className="mt-1 text-sm text-muted">{n.author?.full_name || "Team member"}, {dateTime(n.created_at)}</p></li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="history">
            <h2 id="history" className="text-xl font-extrabold">Enquiry history</h2>
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {((subs.data ?? []) as unknown as Sub[]).map((s) => (
                <li key={s.id} className="py-4">
                  <p className="font-semibold">{ENQUIRY_LABEL[s.enquiry_type] ?? s.enquiry_type}{(s.programs?.title || s.program_title) ? `, ${s.programs?.title || s.program_title}` : ""}{s.certification_name ? `, certification ${s.certification_name}` : ""}</p>
                  <p className="text-sm text-muted">{dateTime(s.created_at)}{s.source ? `, from ${s.source}` : ""}</p>
                  {s.organization && <p className="mt-2 text-[15px]">Organisation: {s.organization}</p>}
                  {s.message && <p className="mt-2 whitespace-pre-line">{s.message}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
      <div className="h-16" />
    </>
  );
}
