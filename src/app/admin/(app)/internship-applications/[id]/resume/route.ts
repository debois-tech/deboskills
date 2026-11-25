import { NextResponse } from "next/server";
import { logActivity } from "@/lib/admin/activity";
import { can, getAdmin } from "@/lib/admin/auth";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Opens an applicant's resume through a link that works for 60 seconds. Only Super Admin and Admissions Manager (storage policy checks it again). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getAdmin();
  if (!admin?.isActive || !can(admin, "internshipApplications")) return new Response("Forbidden", { status: 403 });
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response("Not found", { status: 404 });
  const supabase = await serverClient();
  const { data: row } = await supabase.from("internship_applications").select("resume_path").eq("id", id).maybeSingle();
  if (!row?.resume_path) return new Response("No resume on file", { status: 404 });
  const { data, error } = await supabase.storage.from("resumes").createSignedUrl(row.resume_path, 60);
  if (error || !data) return new Response("The resume could not be opened", { status: 502 });
  await logActivity(admin, "internship_application.resume_opened", "internship_application", id);
  return NextResponse.redirect(data.signedUrl, { status: 307, headers: { "Cache-Control": "no-store" } });
}
