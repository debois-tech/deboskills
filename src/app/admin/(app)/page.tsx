import Link from "next/link";
import { AdminTitle, ENQUIRY_LABEL, LEAD_STATUS_LABEL, Notice, Pill, TableWrap, dateTime, td, th } from "@/components/admin/ui";
import { can, requireRole, ROLES } from "@/lib/admin/auth";
import { todayIst } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

const sevenDaysAgo = () => new Date(Date.now() - 7 * 864e5).toISOString();
type LeadLite ={ status: string; program_id: string | null; programs: { title: string } | null };
type Recent = { id: string; name: string; enquiry_type: string; status: string; created_at: string; programs: { title: string } | null };

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireRole(ROLES);
  const { denied } = await searchParams;
  const supabase = await serverClient();
  const canLeads = can(admin, "leads");

  const week = sevenDaysAgo();
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [published, drafts, total, fresh, lastWeek, leadRows, recent] = await Promise.all([
    count(supabase.from("programs").select("id", { count: "exact", head: true }).eq("status", "published")),
    count(supabase.from("programs").select("id", { count: "exact", head: true }).eq("status", "draft")),
    canLeads ? count(supabase.from("leads").select("id", { count: "exact", head: true })) : 0,
    canLeads ? count(supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new")) : 0,
    canLeads ? count(supabase.from("leads").select("id", { count: "exact", head: true }).gte("created_at", week)) : 0,
    canLeads ? supabase.from("leads").select("status, program_id, programs(title)").limit(5000) : null,
    canLeads ? supabase.from("leads").select("id, name, enquiry_type, status, created_at, programs(title)").order("created_at", { ascending: false }).limit(8) : null,
  ]);

  // Counts for the other modules, each shown only to the roles that manage that module. Every number comes from real records.
  const canApps = can(admin, "applications"), canContent = can(admin, "certifications"), canEvents = can(admin, "events");
  const [apps, newApps, enrolled, activeInternships, certs, openBatches, upcomingEvents, regs] = await Promise.all([
    canApps ? count(supabase.from("applications").select("id", { count: "exact", head: true })) : 0,
    canApps ? count(supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "new")) : 0,
    canApps ? count(supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "enrolled")) : 0,
    canContent ? count(supabase.from("internships").select("id", { count: "exact", head: true }).eq("status", "published").eq("phase", "open").or(`application_deadline.is.null,application_deadline.gte.${todayIst()}`)) : 0,
    canContent ? count(supabase.from("certifications").select("id", { count: "exact", head: true }).eq("status", "published")) : 0,
    canContent ? count(supabase.from("batches").select("id", { count: "exact", head: true }).eq("registration_open", true)) : 0,
    canEvents ? count(supabase.from("events").select("id", { count: "exact", head: true }).eq("status", "published").in("phase", ["upcoming", "registration_open", "registration_closed"])) : 0,
    canEvents ? count(supabase.from("event_registrations").select("id", { count: "exact", head: true }).neq("status", "cancelled")) : 0,
  ]);

  const rows = ((leadRows?.data ?? []) as unknown as LeadLite[]);
  const byStatus = new Map<string, number>(), byProgram = new Map<string, number>();
  for (const r of rows) {
    byStatus.set(r.status, (byStatus.get(r.status) ?? 0) + 1);
    const t = r.programs?.title ?? "No program chosen";
    byProgram.set(t, (byProgram.get(t) ?? 0) + 1);
  }
  const stats: [string, number][] = [["Published programs", published], ["Draft programs", drafts], ...(canLeads ? ([["Total enquiries", total], ["New, not yet contacted", fresh], ["Enquiries in the last 7 days", lastWeek]] as [string, number][]) : []),
    ...(canApps ? ([["Applications", apps], ["New applications", newApps], ["Enrolled", enrolled]] as [string, number][]) : []),
    ...(canContent ? ([["Published certifications", certs], ["Batches open for registration", openBatches], ["Internships open", activeInternships]] as [string, number][]) : []),
    ...(canEvents ? ([["Upcoming events", upcomingEvents], ["Event registrations", regs]] as [string, number][]) : []),
  ];

  return (
    <>
      <AdminTitle title="Overview" lead={`Signed in as ${admin.fullName || admin.email}.`} />
      {denied && <Notice kind="error">Your role does not have access to that page.</Notice>}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-t-2 border-ink pt-6 lg:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="display mt-1 text-4xl font-mono sm:text-5xl">{v.toLocaleString("en-IN")}</dd>
          </div>
        ))}
      </dl>

      {canLeads && (
        <div className="mt-14 grid gap-12 xl:grid-cols-2">
          <section aria-labelledby="by-status">
            <h2 id="by-status" className="text-xl font-extrabold">Where leads are in the process</h2>
            {rows.length === 0 ? <p className="mt-4 text-muted">No enquiries yet.</p> : (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {Object.entries(LEAD_STATUS_LABEL).map(([k, label]) => (
                  <li key={k} className="flex items-center justify-between gap-4 py-3"><span>{label}</span><span className="font-mono font-semibold">{byStatus.get(k) ?? 0}</span></li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="by-program">
            <h2 id="by-program" className="text-xl font-extrabold">Enquiries by program</h2>
            {byProgram.size === 0 ? <p className="mt-4 text-muted">No enquiries yet.</p> : (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {[...byProgram.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t, n]) => (
                  <li key={t} className="flex items-center justify-between gap-4 py-3"><span className="min-w-0 truncate">{t}</span><span className="font-mono font-semibold">{n}</span></li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="recent" className="xl:col-span-2">
            <div className="flex items-end justify-between gap-4"><h2 id="recent" className="text-xl font-extrabold">Recent enquiries</h2><Link href="/admin/leads" className="text-sm font-semibold text-brand-text underline underline-offset-4">All leads</Link></div>
            {(recent?.data ?? []).length === 0 ? <p className="mt-4 text-muted">Enquiries will appear here as they arrive.</p> : (
              <div className="mt-4"><TableWrap label="Recent enquiries">
                <table className="w-full min-w-[640px] text-[15px]">
                  <thead><tr><th className={th}>Name</th><th className={th}>Type</th><th className={th}>Program</th><th className={th}>Status</th><th className={th}>Received</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {((recent?.data ?? []) as unknown as Recent[]).map((l) => (
                      <tr key={l.id}>
                        <td className={td}><Link href={`/admin/leads/${l.id}`} className="font-semibold underline-offset-4 hover:underline">{l.name}</Link></td>
                        <td className={td}>{ENQUIRY_LABEL[l.enquiry_type] ?? l.enquiry_type}</td>
                        <td className={td}>{l.programs?.title ?? "None chosen"}</td>
                        <td className={td}><Pill tone={l.status === "new" ? "warn" : "plain"}>{LEAD_STATUS_LABEL[l.status] ?? l.status}</Pill></td>
                        <td className={td}>{dateTime(l.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap></div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
