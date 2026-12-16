import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/(auth)/actions";
import { ProfileForm } from "@/components/bento/ProfileForm";
import { Cover, chipClass, tileClass } from "@/components/bento/Tiles";
import { buttonClass } from "@/components/ui";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { getTags } from "@/lib/data/public";
import { getMe } from "@/lib/student/me";
import { NOTICE_LABEL } from "@/lib/student/notices";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My learning", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Item = { key: string; title: string; image: string; href: string; done: number; isProgram: boolean };
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export default async function AccountPage() {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const sb = await serverClient();
  const [me, tags, { data: profile }, { data: rows }] = await Promise.all([
    getMe(), getTags(),
    sb.from("profiles").select("phone, city, state, country, interest_ids").eq("id", user.userId).maybeSingle(),
    sb.from("enrollments").select("id, done_lesson_ids, programs(title, slug, image_path, banner_path), certifications(name, slug, banner_path, badge_path)").eq("user_id", user.userId).order("created_at", { ascending: false }),
  ]);
  const items = (rows ?? []).flatMap((r): Item[] => {
    const p = one(r.programs as unknown as { title: string; slug: string; image_path: string | null; banner_path: string | null } | null);
    const c = one(r.certifications as unknown as { name: string; slug: string; banner_path: string | null; badge_path: string | null } | null);
    const done = ((r.done_lesson_ids as string[] | null) ?? []).length;
    if (p) return [{ key: r.id as string, title: p.title, image: p.image_path || p.banner_path || "", href: `/learn/${p.slug}`, done, isProgram: true }];
    if (c) return [{ key: r.id as string, title: c.name, image: c.banner_path || c.badge_path || "", href: `/certifications/${c.slug}`, done, isProgram: false }];
    return [];
  });
  const [first, ...rest] = items;
  const notices = me.signedIn ? me.notices : [];
  const progress = (i: Item) => (i.isProgram ? (i.done ? `${i.done} ${i.done === 1 ? "lesson" : "lessons"} done` : "Not started") : "Certification");
  const card = `${tileClass} p-6`;

  return (
    <section className="bg-paper py-10 text-ink on-dark sm:py-14" aria-labelledby="account-title">
      <div className="container-x">
        <h1 id="account-title" className="display text-4xl sm:text-5xl">My learning</h1>
        <div className="mt-8 grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="grid gap-4">
            {first ? (
              <article className={`${tileClass} p-3`}>
                <Cover path={first.image} priority className="h-48 rounded-[var(--radius)] sm:h-64" />
                <div className="flex flex-wrap items-end justify-between gap-4 p-3 pt-5">
                  <div>
                    <p className="text-sm text-muted">{first.isProgram ? "Continue where you left off" : "Your certification"}</p>
                    <h2 className="display mt-1 text-2xl sm:text-3xl">{first.title}</h2>
                    <p className="mt-2 text-sm font-semibold text-brand-text">{progress(first)}</p>
                  </div>
                  <Link href={first.href} className={buttonClass()}>{first.isProgram ? (first.done ? "Resume" : "Start") : "Open"}</Link>
                </div>
              </article>
            ) : (
              <div className={card}>
                <h2 className="display text-2xl sm:text-3xl">Nothing here yet</h2>
                <p className="mt-3 text-muted">Programs you enroll in will show up here.</p>
                <p className="mt-6"><Link href="/programs" className={buttonClass()}>Browse programs</Link></p>
              </div>
            )}
            {rest.length > 0 && (
              <ul className="grid gap-4 sm:grid-cols-2">
                {rest.map((i) => (
                  <li key={i.key} className={`${tileClass} relative p-3`}>
                    <Cover path={i.image} sizes="360px" className="h-28 rounded-[var(--radius)]" />
                    <div className="p-2 pt-3">
                      <h3 className="display text-xl"><Link href={i.href} className="after:absolute after:inset-0 after:rounded-[var(--radius-lg)]">{i.title}</Link></h3>
                      <p className="mt-1 text-sm text-muted">{progress(i)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className={card}>
              <h2 className="display text-2xl">Coming up</h2>
              {notices.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {notices.map((n) => (
                    <li key={n.href}>
                      <Link href={n.href} className="flex min-h-14 flex-wrap items-center gap-3 rounded-[var(--radius)] border border-line px-4 py-2 hover:border-brand-text">
                        <span className={chipClass}>{NOTICE_LABEL[n.kind]}</span>
                        <span className="font-semibold">{n.title}</span>
                        <span className="ml-auto text-sm font-semibold text-brand-text">View ticket</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-muted">No events booked. <Link href="/events" className="font-semibold text-ink underline underline-offset-4">See what is scheduled</Link>.</p>}
            </div>
          </div>
          <div className="grid gap-4">
            <div className={card}>
              <h2 className="display text-2xl">Complete your profile</h2>
              <ProfileForm email={user.email} tags={tags}
                profile={{ fullName: user.fullName, phone: profile?.phone ?? "", city: profile?.city ?? "", state: profile?.state ?? "", country: profile?.country ?? "", interestIds: (profile?.interest_ids as string[] | null) ?? [] }} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <form action={signOut}><button type="submit" className={buttonClass("secondary")}>Sign out</button></form>
              {user.role === "admin" && <Link href="/admin" className={buttonClass("secondary")}>Open the admin</Link>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
