import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AdminTitle, APPLICATION_STATUS_LABEL, ENQUIRY_LABEL, LEAD_STATUS_LABEL, SOURCE_LABEL, Pill, adminButtonQuiet, dateTime,
} from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { formatInr } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { storedLessons, toLesson } from "@/lib/lessons";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Student" };

type Profile = {
  full_name: string | null; email: string | null; phone: string | null; city: string | null; state: string | null; country: string | null;
  is_active: boolean | null; interest_ids: string[] | null; created_at: string;
};
type Enrollment = {
  id: string; amount: number | null; source: string | null; created_at: string; done_lesson_ids: string[] | null; program_id: string | null;
  programs: { title: string } | null; certifications: { name: string } | null;
};
type Ticket = { id: string; ticket_code: string; status: string; created_at: string; event_title: string | null; events: { title: string; starts_at: string | null } | null };
type Entry = { key: string; href: string; title: string; status: string; at: string };

const card = "rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5";
const heading = "mb-3 text-lg font-bold";
const bar = "h-1.5 w-full overflow-hidden rounded-full bg-forest-3 [&::-moz-progress-bar]:bg-glow [&::-webkit-progress-bar]:bg-forest-3 [&::-webkit-progress-value]:bg-glow";
const none = (text: string) => <p className="text-muted">{text}</p>;

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(ADMIN);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const sb = await serverClient();

  const [profile, enrolled, tickets, tags] = await Promise.all([
    sb.from("profiles").select("full_name, email, phone, city, state, country, is_active, interest_ids, created_at").eq("id", id).eq("role", "student").maybeSingle(),
    sb.from("enrollments").select("id, amount, source, created_at, done_lesson_ids, program_id, programs(title), certifications(name)").eq("user_id", id).order("created_at", { ascending: false }),
    sb.from("event_registrations").select("id, ticket_code, status, created_at, event_title, events(title, starts_at)").eq("user_id", id).order("created_at", { ascending: false }),
    sb.from("tags").select("id, name"),
  ]);
  for (const r of [profile, enrolled, tickets]) if (r.error) throw new Error(r.error.message);
  if (!profile.data) notFound();
  const p = profile.data as Profile;
  const rows = (enrolled.data ?? []) as unknown as Enrollment[];
  const courses = rows.filter((r) => r.programs), certs = rows.filter((r) => r.certifications);

  // Enquiry and application forms are filled without signing in, so the email address is the only link to this account.
  const like = (p.email ?? "").replace(/[\\%_]/g, "\\$&").replace(/\*/g, "_");
  const ids = courses.map((c) => c.program_id as string);
  const [content, leads, applications, internships] = await Promise.all([
    ids.length ? sb.from("program_content").select("program_id, lessons").in("program_id", ids) : { data: [], error: null },
    like ? sb.from("leads").select("id, enquiry_type, status, last_submitted_at, program_title, certification_name").ilike("email", like) : { data: [], error: null },
    like ? sb.from("applications").select("id, program_title, status, created_at").ilike("email", like) : { data: [], error: null },
    like ? sb.from("internship_applications").select("id, internship_title, status, created_at").ilike("email", like) : { data: [], error: null },
  ]);
  for (const r of [content, leads, applications, internships]) if (r.error) throw new Error(r.error.message);
  const lessonsOf = new Map((content.data ?? []).map((c) => [c.program_id as string, storedLessons(c.lessons).map(toLesson)]));

  const enquiries: Entry[] = [
    ...(leads.data ?? []).map((l) => ({ key: l.id, href: `/admin/leads/${l.id}`, title: `${ENQUIRY_LABEL[l.enquiry_type] ?? l.enquiry_type}${l.program_title || l.certification_name ? `: ${l.program_title || l.certification_name}` : ""}`, status: LEAD_STATUS_LABEL[l.status] ?? l.status, at: l.last_submitted_at })),
    ...(applications.data ?? []).map((a) => ({ key: a.id, href: `/admin/applications/${a.id}`, title: `Program application: ${a.program_title || "—"}`, status: APPLICATION_STATUS_LABEL[a.status] ?? a.status, at: a.created_at })),
    ...(internships.data ?? []).map((a) => ({ key: a.id, href: `/admin/internship-applications/${a.id}`, title: `Internship application: ${a.internship_title || "—"}`, status: APPLICATION_STATUS_LABEL[a.status] ?? a.status, at: a.created_at })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const interests = (tags.data ?? []).filter((t) => (p.interest_ids ?? []).includes(t.id)).map((t) => t.name).join(", ");
  const details: [string, React.ReactNode][] = [
    ["Email", p.email ? <a href={`mailto:${p.email}`} className="hover:underline">{p.email}</a> : ""],
    ["Number", p.phone ? <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="tabular-nums hover:underline">{p.phone}</a> : ""],
    ["City", p.city], ["State", p.state], ["Country", p.country], ["Interests", interests], ["Joined", dateTime(p.created_at)],
    ["Account", p.is_active === false ? "Deactivated" : "Active"],
  ];
  const paid = (r: Enrollment) => `${SOURCE_LABEL[r.source ?? ""] ?? r.source ?? "—"} · ${formatInr(r.amount ?? 0)} · ${dateTime(r.created_at)}`;

  return (
    <div className="space-y-8 pb-10">
      <div>
        <Link href="/admin/students" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">← All students</Link>
        <AdminTitle title={p.full_name?.trim() || p.email || "Unnamed student"} actions={p.email ? (
          <>
            <Link prefetch={false} href={`/admin/payments?email=${encodeURIComponent(p.email)}`} className={adminButtonQuiet}>Give access</Link>
            <Link prefetch={false} href={`/admin/users?q=${encodeURIComponent(p.email)}`} className={adminButtonQuiet}>Change role</Link>
          </>
        ) : undefined} />
        <dl className={`${card} grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4`}>
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-muted">{label}</dt>
              <dd className="mt-1 break-words">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section>
        <h2 className={heading}>Courses ({courses.length})</h2>
        {courses.length === 0 ? none("Not enrolled in any program.") : (
          <ul className="space-y-3">
            {courses.map((c) => {
              const lessons = lessonsOf.get(c.program_id as string) ?? [];
              const ticks = new Set(c.done_lesson_ids ?? []);
              const done = lessons.filter((l) => ticks.has(l.id)).length;
              const title = c.programs!.title || "Untitled program";
              return (
                <li key={c.id} className={card}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h3 className="min-w-0 break-words font-bold">{title}</h3>
                    <p className="text-sm font-semibold tabular-nums">{lessons.length ? `${done} of ${lessons.length} lessons · ${Math.round((done / lessons.length) * 100)}%` : "No lessons added yet"}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">{paid(c)}</p>
                  {lessons.length > 0 && (
                    <>
                      <progress value={done} max={lessons.length} aria-label={`${title} progress`} className={`mt-3 ${bar}`} />
                      <details className="mt-1">
                        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">Lesson by lesson</summary>
                        <ol className="divide-y divide-line">
                          {lessons.map((l, i) => (
                            <li key={l.id || i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                              <span className="min-w-0 break-words">{i + 1}. {l.title} <span className="text-sm text-muted">({l.section ? `${l.section}, ` : ""}{l.type})</span></span>
                              <Pill tone={ticks.has(l.id) ? "good" : "plain"}>{ticks.has(l.id) ? "Done" : "Not done"}</Pill>
                            </li>
                          ))}
                        </ol>
                      </details>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-2 text-sm text-muted">Lesson notes are private to the student and are not shown here.</p>
      </section>

      <section>
        <h2 className={heading}>Certifications ({certs.length})</h2>
        {certs.length === 0 ? none("No certifications.") : (
          <ul className="space-y-3">
            {certs.map((c) => (
              <li key={c.id} className={card}>
                <h3 className="break-words font-bold">{c.certifications!.name || "Untitled certification"}</h3>
                <p className="mt-1 text-sm text-muted">{paid(c)} · progress is not tracked for certifications</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className={heading}>Event tickets ({tickets.data?.length ?? 0})</h2>
        {!tickets.data?.length ? none("No event tickets.") : (
          <ul className="space-y-3">
            {(tickets.data as unknown as Ticket[]).map((t) => (
              <li key={t.id} className={`${card} flex flex-wrap items-center justify-between gap-x-4 gap-y-2`}>
                <div className="min-w-0">
                  <h3 className="break-words font-bold">{t.events?.title || t.event_title || "Event"}</h3>
                  <p className="mt-1 text-sm text-muted">{t.ticket_code} · booked {dateTime(t.created_at)}{t.events?.starts_at ? ` · event on ${dateTime(t.events.starts_at)}` : ""}</p>
                </div>
                <Pill tone={t.status === "attended" ? "good" : t.status === "cancelled" ? "warn" : "plain"}><span className="capitalize">{t.status}</span></Pill>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className={heading}>Enquiries and applications ({enquiries.length})</h2>
        {enquiries.length === 0 ? none("Nothing sent with this email address.") : (
          <ul className="space-y-3">
            {enquiries.map((e) => (
              <li key={e.key} className={`${card} flex flex-wrap items-center justify-between gap-x-4 gap-y-2`}>
                <div className="min-w-0">
                  <Link prefetch={false} href={e.href} className="inline-flex min-h-11 items-center break-words font-semibold underline underline-offset-4">{e.title}</Link>
                  <p className="text-sm text-muted">{dateTime(e.at)}</p>
                </div>
                <Pill>{e.status}</Pill>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-sm text-muted">Matched by email address, since these forms do not need a sign-in.</p>
      </section>
    </div>
  );
}
