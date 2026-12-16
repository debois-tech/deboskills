import { AdminTitle, TableWrap, dateTime, td, th } from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Students" };

type Row = { id: string; full_name: string; email: string; phone: string; city: string; country: string; interest_ids: string[]; created_at: string; enrollments: { count: number }[] };

export default async function StudentsPage() {
  await requireRole(ADMIN);
  const sb = await serverClient();
  const [{ data, error }, { data: tagRows }] = await Promise.all([
    // ponytail: newest 500, add paging when there are more students than that
    sb.from("profiles").select("id, full_name, email, phone, city, country, interest_ids, created_at, enrollments(count)").eq("role", "student").order("created_at", { ascending: false }).limit(500),
    sb.from("tags").select("id, name"),
  ]);
  if (error) throw new Error(error.message);
  const tag = new Map((tagRows ?? []).map((t) => [t.id as string, t.name as string]));
  const rows = (data ?? []) as unknown as Row[];
  return (
    <>
      <AdminTitle title="Students" lead="Everyone who signed up, newest first." />
      {rows.length === 0 ? <p className="text-muted">No students have signed up yet.</p> : (
        <TableWrap label="Students">
          <table className="w-full min-w-[900px] text-[15px]">
            <thead><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Phone</th><th className={th}>Place</th><th className={th}>Interests</th><th className={th}>Enrolled in</th><th className={th}>Joined</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className={`${td} font-semibold`}>{s.full_name || "Not added"}</td>
                  <td className={td}>{s.email}</td>
                  <td className={td}>{s.phone}</td>
                  <td className={td}>{[s.city, s.country].filter(Boolean).join(", ")}</td>
                  <td className={td}>{(s.interest_ids ?? []).map((id) => tag.get(id)).filter(Boolean).join(", ")}</td>
                  <td className={td}>{s.enrollments[0]?.count ?? 0}</td>
                  <td className={td}>{dateTime(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
