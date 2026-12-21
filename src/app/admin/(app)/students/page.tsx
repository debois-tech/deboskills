import { AdminTitle, EmptyState, Notice } from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import type { StudentRow } from "@/lib/admin/student-search";
import { serverClient } from "@/lib/supabase/server";
import { StudentTable } from "./StudentTable";

export const metadata = { title: "Students" };

type Named = { title?: string; name?: string } | null;
type Row = {
  id: string; full_name: string | null; email: string | null; phone: string | null; city: string | null; state: string | null; is_active: boolean | null; interest_ids: string[] | null;
  enrollments: { programs: Named; certifications: Named }[] | null;
  event_registrations: { event_title: string | null; status: string | null }[] | null;
};

// ponytail: search and filters run in the browser over the newest CAP students; past that, move them into the database. The notice below says when.
// 1000 is also Supabase's default row limit per request.
const CAP = 1000;

export default async function StudentsPage() {
  await requireRole(ADMIN);
  const sb = await serverClient();
  const [{ data, error, count }, { data: tagRows }] = await Promise.all([
    sb.from("profiles").select("id, full_name, email, phone, city, state, is_active, interest_ids, enrollments(programs(title), certifications(name)), event_registrations(event_title, status)", { count: "exact" })
      .eq("role", "student").order("created_at", { ascending: false }).limit(CAP),
    sb.from("tags").select("id, name"),
  ]);
  if (error) throw new Error(error.message);
  const tag = new Map((tagRows ?? []).map((t) => [t.id as string, (t.name ?? "") as string]));
  const students: StudentRow[] = ((data ?? []) as unknown as Row[]).map((s) => ({
    id: s.id, name: s.full_name?.trim() ?? "", email: s.email ?? "", phone: s.phone?.trim() ?? "", city: s.city ?? "", state: s.state ?? "", active: s.is_active !== false,
    interests: (s.interest_ids ?? []).map((id) => tag.get(id) ?? "").filter(Boolean),
    access: [
      ...(s.enrollments ?? []).map((e) => e.programs?.title || e.certifications?.name || "").filter(Boolean),
      ...(s.event_registrations ?? []).filter((r) => r.status !== "cancelled").map((r) => `Ticket: ${r.event_title || "—"}`),
    ],
  }));
  const total = count ?? students.length;
  return (
    <div className="admin-wide">
      <AdminTitle title="Students" lead="Everyone who signed up, newest first." />
      {total > students.length && <Notice kind="ok">Showing the newest {students.length} of {total} students. Search, filters and sorting cover only these.</Notice>}
      {students.length === 0 ? <EmptyState>No students have signed up yet.</EmptyState> : <StudentTable students={students} />}
    </div>
  );
}
