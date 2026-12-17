import { GrantAccessForm } from "@/components/admin/GrantAccessForm";
import { AdminTitle, Notice, Pill, TableWrap, dateTime, td, th } from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { formatInr } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";
import { revokeAccess } from "../student-actions";

export const metadata = { title: "Payments" };

type Row = { id: string; amount: number; source: string; created_at: string; profiles: { full_name: string; email: string } | null; programs: { title: string } | null; certifications: { name: string } | null };
const SOURCE: Record<string, string> = { free: "Free", admin: "Given by admin", razorpay: "Razorpay", test: "Test payment" };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; email?: string }> }) {
  await requireRole(ADMIN);
  const { saved, error, email } = await searchParams;
  const sb = await serverClient();
  const [list, programs, certs, events] = await Promise.all([
    sb.from("enrollments").select("id, amount, source, created_at, profiles(full_name, email), programs(title), certifications(name)").order("created_at", { ascending: false }).limit(500),
    sb.from("programs").select("id, title").order("title"),
    sb.from("certifications").select("id, name").order("name"),
    sb.from("events").select("id, title").eq("status", "published").order("starts_at", { ascending: false }),
  ]);
  if (list.error) throw new Error(list.error.message);
  const rows = (list.data ?? []) as unknown as Row[];
  return (
    <>
      <AdminTitle title="Payments and access" lead="Every enrollment, newest first. Event tickets you give here are emailed to the student and listed under that event's registrations." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <GrantAccessForm key={saved} email={email} programs={programs.data ?? []} certs={certs.data ?? []} events={events.data ?? []} />
      {rows.length === 0 ? <p className="mt-8 text-muted">No enrollments yet.</p> : (
        <div className="mt-8 pb-10"><TableWrap label="Enrollments">
          <table className="w-full min-w-[860px] text-[15px]">
            <thead><tr><th className={th}>Student</th><th className={th}>For</th><th className={th}>Amount</th><th className={th}>How</th><th className={th}>When</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={td}><span className="block font-semibold">{r.profiles?.full_name || "Not added"}</span><span className="text-muted">{r.profiles?.email}</span></td>
                  <td className={td}>{r.programs?.title ?? r.certifications?.name}</td>
                  <td className={td}>{formatInr(r.amount)}</td>
                  <td className={td}><Pill tone="plain">{SOURCE[r.source] ?? r.source}</Pill></td>
                  <td className={td}>{dateTime(r.created_at)}</td>
                  <td className={td}>
                    <details>
                      <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">Remove access</summary>
                      <form action={revokeAccess}><input type="hidden" name="id" value={r.id} /><button type="submit" className="min-h-11 text-sm font-semibold text-error underline underline-offset-4">Yes, remove</button></form>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap></div>
      )}
    </>
  );
}
