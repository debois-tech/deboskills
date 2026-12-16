import { todayIst } from "@/lib/data/types";

export type NoticeKind = "live" | "today" | "tomorrow" | "upcoming";
export const NOTICE_LABEL: Record<NoticeKind, string> = { live: "Live now", today: "Today", tomorrow: "Tomorrow", upcoming: "Upcoming" };

/** Where an event stands for someone holding a ticket. Null when it has no date or is over. An event with no end time counts as live for two hours. */
export function noticeKind(startsAt: string | null, endsAt: string | null, now = new Date()): NoticeKind | null {
  if (!startsAt) return null;
  const start = new Date(startsAt), end = endsAt ? new Date(endsAt) : new Date(+start + 2 * 3600_000);
  if (now >= end) return null;
  if (now >= start) return "live";
  const day = todayIst(start);
  if (day === todayIst(now)) return "today";
  if (day === todayIst(new Date(+now + 86_400_000))) return "tomorrow";
  return "upcoming";
}
