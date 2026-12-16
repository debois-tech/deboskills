import Link from "next/link";
import { AdminTitle, Notice, adminButton, adminButtonQuiet, dateTime } from "@/components/admin/ui";
import { requireRole, ADMIN } from "@/lib/admin/auth";
import { formatInr } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";

const WEEK = 7 * 864e5;
const clock = () => Date.now();
const card = "rounded-[var(--radius-lg)] border border-line bg-wash p-5 sm:p-6";
type Enrollment = { id: string; amount: number; created_at: string; profiles: { full_name: string; email: string } | null; programs: { title: string } | null; certifications: { name: string } | null };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireRole(ADMIN);
  const { denied } = await searchParams;
  const sb = await serverClient();
  const now = clock();
  const ist = new Date(now + 5.5 * 36e5);
  const monthStart = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), 1) - 5.5 * 36e5).toISOString();
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const head = { count: "exact", head: true } as const;
  const [students, enrollments, openEnquiries, month, recentWeeks, recent, events, tags, interests] = await Promise.all([
    count(sb.from("profiles").select("id", head).eq("role", "student")),
    count(sb.from("enrollments").select("id", head)),
    count(sb.from("leads").select("id", head).eq("status", "new")),
    // ponytail: sums in JS over at most 5000 rows, move to a SQL aggregate if a month ever has more paid enrollments
    sb.from("enrollments").select("amount").gte("created_at", monthStart).limit(5000),
    sb.from("enrollments").select("created_at").gte("created_at", new Date(now - 8 * WEEK).toISOString()).limit(5000),
    sb.from("enrollments").select("id, amount, created_at, profiles(full_name, email), programs(title), certifications(name)").gt("amount", 0).order("created_at", { ascending: false }).limit(6),
    sb.from("events").select("id, title, starts_at").eq("status", "published").gte("starts_at", new Date(now).toISOString()).order("starts_at").limit(5),
    sb.from("tags").select("id, name"),
    sb.from("profiles").select("interest_ids").eq("role", "student").limit(5000),
  ]);

  const revenue = (month.data ?? []).reduce((n, r) => n + (r.amount as number), 0);
  const weeks = Array<number>(8).fill(0);
  for (const r of recentWeeks.data ?? []) {
    const i = 7 - Math.floor((now - +new Date(r.created_at as string)) / WEEK);
    if (i >= 0 && i < 8) weeks[i]++;
  }
  const top = Math.max(...weeks, 1);
  const picks = new Map<string, number>();
  for (const p of interests.data ?? []) for (const id of (p.interest_ids as string[] | null) ?? []) picks.set(id, (picks.get(id) ?? 0) + 1);
  const topTags = ((tags.data ?? []) as { id: string; name: string }[]).map((t) => ({ ...t, n: picks.get(t.id) ?? 0 })).sort((a, b) => b.n - a.n).slice(0, 6);
  const stats = [["Students", students.toLocaleString("en-IN")], ["Revenue this month", formatInr(revenue)], ["Active enrollments", enrollments.toLocaleString("en-IN")], ["Open enquiries", openEnquiries.toLocaleString("en-IN")]];
  const payments = (recent.data ?? []) as unknown as Enrollment[];

  return (
    <>
      <AdminTitle title="Dashboard" lead={`Signed in as ${admin.fullName || admin.email}.`} actions={<>
        <Link href="/admin/events/new" className={adminButtonQuiet}>New event</Link>
        <Link href="/admin/programs/new" className={adminButton}>New program</Link>
      </>} />
      {denied && <Notice kind="error">Your role does not have access to that page.</Notice>}

      <div className="grid gap-4 pb-10 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className={card}>
            <p className="text-sm text-muted">{k}</p>
            <p className="display mt-2 text-3xl sm:text-4xl">{v}</p>
          </div>
        ))}
        <section aria-labelledby="dash-weeks" className={`${card} sm:col-span-2 xl:col-span-3`}>
          <h2 id="dash-weeks" className="font-bold">Enrollments, last 8 weeks</h2>
          <ol className="mt-5 grid h-44 grid-cols-8 items-end gap-2 sm:gap-3">
            {weeks.map((n, i) => (
              <li key={i} className="flex h-full flex-col justify-end gap-2 text-center">
                <span className="text-xs font-semibold">{n}</span>
                <span aria-hidden className={`block min-h-1 rounded-t-md ${i === 7 ? "bg-glow" : "bg-forest-3"}`} style={{ height: `${(n / top) * 75}%` }} />
                <span className="text-[11px] text-muted">{i === 7 ? "Now" : `-${7 - i}w`}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="dash-tags" className={`${card} sm:col-span-2 xl:col-span-1`}>
          <h2 id="dash-tags" className="font-bold">Top interests</h2>
          {topTags.length === 0 ? <p className="mt-4 text-sm text-muted">No tags yet. <Link href="/admin/tags" className="font-semibold text-ink underline underline-offset-4">Add some</Link>.</p> : (
            <ul className="mt-4 space-y-3">
              {topTags.map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate">{t.name}</span><span className="font-mono font-semibold text-brand-text">{t.n}</span></li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="dash-pay" className={`${card} sm:col-span-2 xl:col-span-3`}>
          <div className="flex items-baseline justify-between gap-3"><h2 id="dash-pay" className="font-bold">Recent payments</h2><Link href="/admin/payments" className="text-sm font-semibold text-brand-text underline underline-offset-4">All</Link></div>
          {payments.length === 0 ? <p className="mt-4 text-sm text-muted">Paid enrollments will appear here.</p> : (
            <ul className="mt-4 space-y-3">
              {payments.map((p) => (
                <li key={p.id} className="grid grid-cols-[1fr_auto] gap-x-4 text-sm sm:grid-cols-[1fr_1fr_auto]">
                  <span className="min-w-0 truncate font-semibold">{p.profiles?.full_name || p.profiles?.email}</span>
                  <span className="min-w-0 truncate text-muted max-sm:order-last">{p.programs?.title ?? p.certifications?.name}</span>
                  <span className="text-right font-mono font-semibold">{formatInr(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="dash-events" className={`${card} sm:col-span-2 xl:col-span-1`}>
          <h2 id="dash-events" className="font-bold">Next events</h2>
          {(events.data ?? []).length === 0 ? <p className="mt-4 text-sm text-muted">Nothing scheduled.</p> : (
            <ul className="mt-4 space-y-3">
              {(events.data ?? []).map((e) => (
                <li key={e.id as string} className="text-sm"><Link href={`/admin/events/${e.id}`} className="font-semibold underline-offset-4 hover:underline">{e.title as string}</Link><span className="block text-muted">{dateTime(e.starts_at as string)}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
