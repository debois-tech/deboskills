import "server-only";
import { sendReminderEmail } from "@/lib/notify";
import { noticeKind } from "@/lib/student/notices";
import { serviceClient } from "./service";

// The value stored in event_registrations.reminded for each email we send, and the wording it gets.
const KINDS = { tomorrow: "day_before", today: "same_day", live: "live" } as const;
type Row = { id: string; email: string; ticket_code: string; reminded: string[] | null; events: { title: string; starts_at: string; ends_at: string | null } };

/** Emails ticket holders whose event is tomorrow, today or live. Safe to call as often as you like: each kind goes to a ticket once. */
export async function sendDueReminders(now = new Date()): Promise<{ sent: number; failed: number }> {
  const sb = serviceClient();
  const { data, error } = await sb.from("event_registrations")
    .select("id, email, ticket_code, reminded, events!inner(title, starts_at, ends_at)")
    .not("user_id", "is", null).neq("status", "cancelled").eq("events.status", "published")
    .gte("events.starts_at", new Date(+now - 86_400_000).toISOString()).lte("events.starts_at", new Date(+now + 2 * 86_400_000).toISOString())
    .limit(2000);
  if (error) throw new Error(error.message);
  let sent = 0, failed = 0;
  for (const r of (data ?? []) as unknown as Row[]) {
    const kind = noticeKind(r.events.starts_at, r.events.ends_at, now);
    const reminded = r.reminded ?? []; // TEXT[] without NOT NULL
    if (!kind || kind === "upcoming" || reminded.includes(KINDS[kind])) continue;
    if (!(await sendReminderEmail(kind, { email: r.email, event_title: r.events.title, starts_at: r.events.starts_at, ticket_code: r.ticket_code }))) { failed++; continue; }
    const { error: markError } = await sb.from("event_registrations").update({ reminded: [...reminded, KINDS[kind]] }).eq("id", r.id);
    if (markError) console.error("sendDueReminders", markError.message);
    sent++;
  }
  return { sent, failed };
}
