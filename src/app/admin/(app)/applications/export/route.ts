import { can, getAdmin } from "@/lib/admin/auth";
import { parseApplicationFilters } from "@/lib/admin/applications-query";
import { searchClause } from "@/lib/admin/leads-query";
import { csvCell } from "@/lib/admin/program-form";
import { serverClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const MAX_ROWS = 5000;
type Row = {
  id: string; name: string; phone: string; email: string; college: string; education: string; message: string; status: string; source: string;
  utm_source: string; utm_medium: string; utm_campaign: string; utm_term: string; utm_content: string; created_at: string;
  program_title: string; batch_code: string; programs: { title: string } | null; batches: { code: string } | null; assignee: { full_name: string } | null;
};

/** CSV of the applications matching the same filters as the list. Only Super Admin and Admissions Manager may export; cells are formula-safe. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin?.isActive || !can(admin, "applicationsExport")) return new Response("Forbidden", { status: 403 });

  const f = parseApplicationFilters(Object.fromEntries(new URL(req.url).searchParams));
  let q = (await serverClient()).from("applications")
    .select("id, name, phone, email, college, education, message, status, source, utm_source, utm_medium, utm_campaign, utm_term, utm_content, created_at, program_title, batch_code, programs(title), batches(code), assignee:profiles!assigned_to(full_name)")
    .order("created_at", { ascending: false }).limit(MAX_ROWS);
  if (f.q) q = q.or(searchClause(f.q));
  if (f.status) q = q.eq("status", f.status);
  if (f.program) q = q.eq("program_id", f.program);
  if (f.batch) q = q.eq("batch_id", f.batch);
  const { data, error } = await q;
  if (error) return new Response("Export failed", { status: 500 });

  const head = ["Application ID", "Name", "Phone", "Email", "Program", "Batch", "College or organisation", "Education", "Status", "Counsellor", "Message", "Source", "UTM source", "UTM medium", "UTM campaign", "UTM term", "UTM content", "Applied"];
  const body = ((data ?? []) as unknown as Row[]).map((r) =>
    [r.id, r.name, r.phone, r.email, r.programs?.title || r.program_title, r.batches?.code || r.batch_code, r.college, r.education, r.status, r.assignee?.full_name ?? "", r.message, r.source, r.utm_source, r.utm_medium, r.utm_campaign, r.utm_term, r.utm_content, r.created_at].map(csvCell).join(","));
  const csv = "﻿" + [head.map(csvCell).join(","), ...body].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="deboskills-applications-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
