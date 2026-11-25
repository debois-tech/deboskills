import { can, getAdmin } from "@/lib/admin/auth";
import { searchClause } from "@/lib/admin/leads-query";
import { csvCell } from "@/lib/admin/program-form";
import { REGISTRATION_STATUSES } from "@/lib/data/types";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const MAX_ROWS = 10000;
type Row = { id: string; name: string; phone: string; email: string; organization: string; status: string; created_at: string; source: string; event_title: string; events: { title: string } | null };

/** The participant list as CSV, for the same filters as the list. Super Admin and Event Manager only; cells are formula-safe. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin?.isActive || !can(admin, "eventRegistrations")) return new Response("Forbidden", { status: 403 });
  const p = new URL(req.url).searchParams;
  const event = p.get("event") ?? "", status = p.get("status") ?? "";
  const q = (p.get("q") ?? "").replace(/[,()%*\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  let query = (await serverClient()).from("event_registrations").select("id, name, phone, email, organization, status, created_at, source, event_title, events(title)").order("created_at", { ascending: false }).limit(MAX_ROWS);
  if (q) query = query.or(searchClause(q));
  if ((REGISTRATION_STATUSES as readonly string[]).includes(status)) query = query.eq("status", status);
  if (isUuid(event)) query = query.eq("event_id", event);
  const { data, error } = await query;
  if (error) return new Response("Export failed", { status: 500 });

  const head = ["Registration ID", "Event", "Name", "Phone", "Email", "College or organisation", "Status", "Source", "Registered"];
  const body = ((data ?? []) as unknown as Row[]).map((r) => [r.id, r.events?.title || r.event_title, r.name, r.phone, r.email, r.organization, r.status, r.source, r.created_at].map(csvCell).join(","));
  const csv = "﻿" + [head.map(csvCell).join(","), ...body].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="deboskills-event-participants-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
