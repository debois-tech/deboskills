import { can, getAdmin } from "@/lib/admin/auth";
import { parseApplicationFilters } from "@/lib/admin/applications-query";
import { searchClause } from "@/lib/admin/leads-query";
import { csvCell } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const MAX_ROWS = 5000;
type Row = {
  id: string; name: string; phone: string; email: string; college: string; education: string; skills: string; linkedin_url: string; github_url: string; message: string;
  status: string; source: string; utm_source: string; utm_medium: string; utm_campaign: string; created_at: string; resume_path: string; internship_title: string;
  internships: { title: string } | null; assignee: { full_name: string } | null;
};

/** CSV of the internship applications matching the list's filters. Resume files are not included (open them one by one). Super Admin and Admissions Manager only. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin?.isActive || !can(admin, "internshipApplications")) return new Response("Forbidden", { status: 403 });
  const params = new URL(req.url).searchParams;
  const f = parseApplicationFilters(Object.fromEntries(params));
  const internship = params.get("internship") ?? "";
  let q = (await serverClient()).from("internship_applications")
    .select("id, name, phone, email, college, education, skills, linkedin_url, github_url, message, status, source, utm_source, utm_medium, utm_campaign, created_at, resume_path, internship_title, internships(title), assignee:profiles!assigned_to(full_name)")
    .order("created_at", { ascending: false }).limit(MAX_ROWS);
  if (f.q) q = q.or(searchClause(f.q));
  if (f.status) q = q.eq("status", f.status);
  if (isUuid(internship)) q = q.eq("internship_id", internship);
  const { data, error } = await q;
  if (error) return new Response("Export failed", { status: 500 });

  const head = ["Application ID", "Internship", "Name", "Phone", "Email", "College", "Education", "Skills", "LinkedIn", "GitHub or portfolio", "Resume on file", "Status", "Owner", "Message", "Source", "UTM source", "UTM medium", "UTM campaign", "Applied"];
  const body = ((data ?? []) as unknown as Row[]).map((r) =>
    [r.id, r.internships?.title || r.internship_title, r.name, r.phone, r.email, r.college, r.education, r.skills, r.linkedin_url, r.github_url, r.resume_path ? "yes" : "no", r.status, r.assignee?.full_name ?? "", r.message, r.source, r.utm_source, r.utm_medium, r.utm_campaign, r.created_at].map(csvCell).join(","));
  const csv = "﻿" + [head.map(csvCell).join(","), ...body].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="deboskills-internship-applications-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
