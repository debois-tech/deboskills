import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { CERTIFICATION_SELECT, rowToCertification } from "@/lib/data/map";
import { supabaseConfigured } from "@/lib/data/mode";
import { storedLessons } from "@/lib/lessons";
import type { Certification } from "@/lib/data/types";
import { notesTableMissing } from "@/lib/student/notes";
import { noticeKind, type NoticeKind } from "@/lib/student/notices";
import { serverClient } from "@/lib/supabase/server";

/** What the signed-in person owns, for the /account pages. Read with their own session, so Row Level Security applies. Cached per request. */
export const getStudent = cache(async () => {
  if (!supabaseConfigured()) redirect("/login");
  return requireRole(ROLES);
});

type Base = { id: string; amount: number; source: string; createdAt: string };
export type Course = Base & { title: string; slug: string; image: string; total: number; done: number };
export type OwnedCert = Base & { cert: Certification | null };

const one = (v: unknown) => (Array.isArray(v) ? v[0] ?? null : v ?? null) as Record<string, unknown> | null;

export const getEnrollments = cache(async (): Promise<{ courses: Course[]; certs: OwnedCert[] }> => {
  const user = await getStudent();
  // No status filter: an enrolled student keeps an archived program (policy programs_read_enrolled).
  const db = await serverClient();
  const { data, error } = await db.from("enrollments")
    .select(`id, amount, source, created_at, done_lesson_ids, program_id, certification_id, programs(title, slug, image_path, banner_path, lesson_titles), certifications(${CERTIFICATION_SELECT})`)
    .eq("user_id", user.userId).order("created_at", { ascending: false });
  if (error) throw new Error(`enrollments: ${error.message}`);
  // Ticks for lessons an admin has since removed must not count towards progress.
  const ids = (data ?? []).flatMap((r) => (r.program_id ? [r.program_id as string] : []));
  const content = ids.length ? await db.from("program_content").select("program_id, lessons").in("program_id", ids) : { data: [], error: null };
  if (content.error) throw new Error(`program_content: ${content.error.message}`);
  const live = new Map((content.data ?? []).map((c) => [c.program_id as string, new Set(storedLessons(c.lessons).map((l) => l.id))]));
  const courses: Course[] = [], certs: OwnedCert[] = [];
  for (const r of (data ?? []) as Record<string, unknown>[]) {
    const base = { id: r.id as string, amount: (r.amount as number) ?? 0, source: (r.source as string) ?? "", createdAt: r.created_at as string };
    const p = one(r.programs), c = one(r.certifications);
    if (p) {
      const lessons = live.get(r.program_id as string), ticks = (r.done_lesson_ids as string[] | null) ?? [];
      const total = lessons?.size ?? ((p.lesson_titles as string[] | null) ?? []).length;
      const done = lessons ? ticks.filter((id) => lessons.has(id)).length : Math.min(ticks.length, total);
      courses.push({ ...base, title: p.title as string, slug: p.slug as string, image: (p.image_path as string) || (p.banner_path as string) || "", total, done });
    } else if (r.certification_id) certs.push({ ...base, cert: c ? rowToCertification(c) : null });
  }
  return { courses, certs };
});

export type Ticket = {
  code: string; title: string; startsAt: string | null; venue: string; createdAt: string; cancelled: boolean;
  /** false when the event is no longer published, so its ticket page cannot be shown */
  open: boolean;
  upcoming: boolean; kind: NoticeKind | null;
};

export const getTickets = cache(async (): Promise<Ticket[]> => {
  const user = await getStudent();
  const { data, error } = await (await serverClient()).from("event_registrations")
    .select("ticket_code, status, created_at, event_title, events(title, starts_at, ends_at, venue)")
    .eq("user_id", user.userId).order("created_at", { ascending: false });
  if (error) throw new Error(`event_registrations: ${error.message}`);
  return (data ?? []).map((r): Ticket => {
    const e = one(r.events);
    const startsAt = (e?.starts_at as string | null) ?? null, cancelled = r.status === "cancelled";
    const kind = e && !cancelled ? noticeKind(startsAt, (e.ends_at as string | null) ?? null) : null;
    return {
      code: r.ticket_code as string, title: (e?.title as string) || (r.event_title as string) || "Event", startsAt,
      venue: (e?.venue as string) ?? "", createdAt: r.created_at as string, cancelled, open: Boolean(e) && !cancelled,
      upcoming: Boolean(e) && !cancelled && (!startsAt || kind !== null), kind,
    };
  }).sort((a, b) => (a.startsAt ?? "9").localeCompare(b.startsAt ?? "9"));
});

export type NoteLoad = { state: "ok"; body: string } | { state: "off" } | { state: "error" };

/** The signed-in student's own note for one lesson (always filtered by their user id; Row Level Security hides everyone else's anyway). Never throws: the learn page must work without notes. */
export async function getNote(programId: string, lessonId: string): Promise<NoteLoad> {
  const user = await getStudent();
  const { data, error } = await (await serverClient()).from("lesson_notes").select("body")
    .eq("user_id", user.userId).eq("program_id", programId).eq("lesson_id", lessonId).maybeSingle();
  if (error) {
    if (notesTableMissing(error)) return { state: "off" };
    console.error("lesson_notes", error.message);
    return { state: "error" };
  }
  return { state: "ok", body: (data?.body as string | undefined) ?? "" };
}
