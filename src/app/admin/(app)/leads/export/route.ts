import { ACCESS, getAdmin } from "@/lib/admin/auth";
import { parseLeadFilters, searchClause } from "@/lib/admin/leads-query";
import { csvCell } from "@/lib/admin/program-form";
import { serverClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const MAX_ROWS = 5000;

type Row = {
  id: string; name: string; phone: string; email: string; enquiry_type: string; status: string; source: string;
  utm_source: string; utm_medium: string; utm_campaign: string; utm_term: string; utm_content: string; created_at: string; last_submitted_at: string;
  programs: { title: string } | null; assignee: { full_name: string } | null;
};

/** CSV of the leads matching the same filters as the list. Only Super Admin and Lead Manager may export; cells are formula-safe. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin?.isActive || !(ACCESS.leads as readonly string[]).includes(admin.role)) return new Response("Forbidden", { status: 403 });

  const url = new URL(req.url);
  const f = parseLeadFilters(Object.fromEntries(url.searchParams));
  let q = (await serverClient()).from("leads")
    .select("id, name, phone, email, enquiry_type, status, source, utm_source, utm_medium, utm_campaign, utm_term, utm_content, created_at, last_submitted_at, programs(title), assignee:profiles!assigned_to(full_name)")
    .order("created_at", { ascending: false }).limit(MAX_ROWS);
  if (f.q) q = q.or(searchClause(f.q));
  if (f.status) q = q.eq("status", f.status);
  if (f.program) q = q.eq("program_id", f.program);
  const { data, error } = await q;
  if (error) return new Response("Export failed", { status: 500 });

  const head = ["Lead ID", "Name", "Phone", "Email", "Program", "Enquiry type", "Status", "Assigned to", "Source", "UTM source", "UTM medium", "UTM campaign", "UTM term", "UTM content", "First enquiry", "Last enquiry"];
  const body = ((data ?? []) as unknown as Row[]).map((r) =>
    [r.id, r.name, r.phone, r.email, r.programs?.title ?? "", r.enquiry_type, r.status, r.assignee?.full_name ?? "", r.source, r.utm_source, r.utm_medium, r.utm_campaign, r.utm_term, r.utm_content, r.created_at, r.last_submitted_at].map(csvCell).join(","));
  const csv = "﻿" + [head.map(csvCell).join(","), ...body].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="deboskills-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
