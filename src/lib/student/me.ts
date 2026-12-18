import "server-only";
import { getAdmin } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { serverClient } from "@/lib/supabase/server";
import { noticeKind, type NoticeKind } from "./notices";

export type Notice = { kind: NoticeKind; title: string; href: string };
export type Me =
  | { signedIn: false }
  | { signedIn: true; name: string; role: "admin" | "student"; interestIds: string[]; programIds: string[]; certificationIds: string[]; tickets: Record<string, string>; notices: Notice[] };

/** Everything the public pages need to know about the signed-in person. Read with their own session, so Row Level Security applies. */
export async function getMe(): Promise<Me> {
  if (!supabaseConfigured()) return { signedIn: false };
  const user = await getAdmin();
  if (!user?.isActive) return { signedIn: false };
  const sb = await serverClient();
  const [profile, enrolled, tickets] = await Promise.all([
    sb.from("profiles").select("interest_ids").eq("id", user.userId).maybeSingle(),
    sb.from("enrollments").select("program_id, certification_id").eq("user_id", user.userId),
    sb.from("event_registrations").select("ticket_code, event_id, events(title, starts_at, ends_at)").eq("user_id", user.userId).neq("status", "cancelled"),
  ]);
  const rows = tickets.data ?? [];
  const order: NoticeKind[] = ["live", "today", "tomorrow", "upcoming"];
  const notices = rows.flatMap((r): Notice[] => {
    const e = (Array.isArray(r.events) ? r.events[0] : r.events) as { title: string; starts_at: string | null; ends_at: string | null } | null;
    const kind = e ? noticeKind(e.starts_at, e.ends_at) : null;
    return e && kind ? [{ kind, title: e.title, href: `/account/tickets/${r.ticket_code}` }] : [];
  }).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  const ids = (k: "program_id" | "certification_id") => (enrolled.data ?? []).map((e) => e[k] as string | null).filter((x): x is string => Boolean(x));
  return {
    signedIn: true, name: user.fullName || user.email, role: user.role,
    interestIds: (profile.data?.interest_ids as string[] | null) ?? [],
    programIds: ids("program_id"), certificationIds: ids("certification_id"),
    tickets: Object.fromEntries(rows.filter((r) => r.event_id).map((r) => [r.event_id as string, r.ticket_code as string])),
    notices,
  };
}
