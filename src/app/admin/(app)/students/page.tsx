import Link from "next/link";
import { AdminTitle, adminButtonQuiet, adminField, dateTime } from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Students" };

type Named = { title?: string; name?: string } | null;
type Row = {
  id: string; full_name: string; email: string; phone: string; city: string; state: string; country: string; is_active: boolean; interest_ids: string[]; created_at: string;
  enrollments: { programs: Named; certifications: Named }[];
  event_registrations: { event_title: string; status: string }[];
};

const none = <span className="text-muted">Not added</span>;
function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="font-mono text-xs uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-1.5 break-words text-[15px]">{children}</dd>
    </div>
  );
}
function Chips({ items, empty }: { items: string[]; empty: React.ReactNode }) {
  if (!items.length) return empty;
  return <ul className="flex flex-wrap gap-1.5">{items.map((t, i) => <li key={i} className="rounded-full border border-line-strong px-2.5 py-0.5 text-[13px]">{t}</li>)}</ul>;
}

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireRole(ADMIN);
  const sb = await serverClient();
  const [{ data, error }, { data: tagRows }, params] = await Promise.all([
    // ponytail: newest 500, searched in memory. Add paging and a database search when there are more students than that.
    sb.from("profiles").select("id, full_name, email, phone, city, state, country, is_active, interest_ids, created_at, enrollments(programs(title), certifications(name)), event_registrations(event_title, status)").eq("role", "student").order("created_at", { ascending: false }).limit(500),
    sb.from("tags").select("id, name"),
    searchParams,
  ]);
  if (error) throw new Error(error.message);
  const tag = new Map((tagRows ?? []).map((t) => [t.id as string, t.name as string]));
  const all = (data ?? []) as unknown as Row[];
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const rows = q ? all.filter((s) => [s.full_name, s.email, s.phone].some((v) => v?.toLowerCase().includes(q.toLowerCase()))) : all;
  return (
    <>
      <AdminTitle title="Students" lead="Everyone who signed up, newest first." />
      {all.length === 0 ? <p className="text-muted">No students have signed up yet.</p> : (
        <div className="admin-narrow pb-10">
          <form className="flex flex-wrap items-center gap-2" role="search">
            <label className="sr-only" htmlFor="q">Search students</label>
            <input id="q" name="q" type="search" defaultValue={q} placeholder="Search by name, email or phone" className={`${adminField} !mt-0 min-w-0 flex-1 sm:max-w-sm`} />
            <button type="submit" className={adminButtonQuiet}>Search</button>
            {q && <Link href="/admin/students" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline underline-offset-4">Clear</Link>}
            <p className="ml-auto text-sm text-muted">{rows.length} {rows.length === 1 ? "student" : "students"}</p>
          </form>
          {rows.length === 0 ? <p className="mt-8 text-muted">Nobody matches that search.</p> : (
            <ul className="mt-4 space-y-3">
              {rows.map((s) => {
                const owns = [
                  ...s.enrollments.map((e) => e.programs?.title ?? e.certifications?.name ?? "").filter(Boolean),
                  ...s.event_registrations.filter((r) => r.status !== "cancelled").map((r) => `Ticket: ${r.event_title}`),
                ];
                return (
                  <li key={s.id} className="rounded-[var(--radius-lg)] border border-line bg-wash p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-glow text-lg font-bold text-forest">{(s.full_name || s.email || "?")[0].toUpperCase()}</span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-bold leading-snug">{s.full_name || "Name not added"}{!s.is_active && <span className="ml-2 align-middle text-xs font-semibold text-error">Deactivated</span>}</h2>
                        <a href={`mailto:${s.email}`} className="break-all text-sm text-muted hover:text-ink">{s.email}</a>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/admin/payments?email=${encodeURIComponent(s.email)}`} className={adminButtonQuiet}>Give access<span className="sr-only"> to {s.email}</span></Link>
                        <Link href={`/admin/users?q=${encodeURIComponent(s.email)}`} className={adminButtonQuiet}>Change role<span className="sr-only"> of {s.email}</span></Link>
                      </div>
                    </div>
                    <dl className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-3">
                      <Field label="Phone">{s.phone ? <a href={`tel:${s.phone}`} className="hover:underline">{s.phone}</a> : none}</Field>
                      <Field label="Location">{[s.city, s.state, s.country].filter(Boolean).join(", ") || none}</Field>
                      <Field label="Joined">{dateTime(s.created_at)}</Field>
                      <Field label="Interests" className="sm:col-span-3"><Chips items={(s.interest_ids ?? []).map((id) => tag.get(id) ?? "").filter(Boolean)} empty={none} /></Field>
                      <Field label={`Has access to (${owns.length})`} className="sm:col-span-3"><Chips items={owns} empty={<span className="text-muted">Nothing yet</span>} /></Field>
                    </dl>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
