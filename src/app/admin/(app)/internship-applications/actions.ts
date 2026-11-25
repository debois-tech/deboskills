"use server";
import { logActivity } from "@/lib/admin/activity";
import { goto, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { APPLICATION_STATUS_VALUES } from "@/lib/admin/applications-query";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

const base = "/admin/internship-applications";

/** Change an internship application's status and owner (Super Admin and Admissions Manager only; the database enforces it too). */
export async function updateInternshipApplication(fd: FormData) {
  const admin = await requireRole(ACCESS.internshipApplications);
  const id = str(fd, "id", 40), status = str(fd, "status", 40), assignee = str(fd, "assignedTo", 40);
  if (!isUuid(id)) goto(base, "error", "That application could not be found.");
  if (!(APPLICATION_STATUS_VALUES as readonly string[]).includes(status)) goto(`${base}/${id}`, "error", "Choose a status from the list.");
  if (assignee && !isUuid(assignee)) goto(`${base}/${id}`, "error", "Choose a person from the list.");
  const { data, error } = await (await serverClient()).from("internship_applications").update({ status, assigned_to: assignee || null }).eq("id", id).select("id");
  if (error || !data?.length) goto(`${base}/${id}`, "error", "The application could not be updated.");
  await logActivity(admin, "internship_application.update", "internship_application", id, status);
  goto(`${base}/${id}`, "saved");
}

/** Remove only the resume file (the application stays). Retention is manual: files are kept until an admin deletes them. */
export async function deleteResume(fd: FormData) {
  const admin = await requireRole(ACCESS.internshipApplications);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto(base, "error", "That application could not be found.");
  const supabase = await serverClient();
  const { data: row } = await supabase.from("internship_applications").select("resume_path").eq("id", id).maybeSingle();
  if (!row) goto(base, "error", "That application could not be found.");
  if (row!.resume_path) {
    const gone = await supabase.storage.from("resumes").remove([row!.resume_path]);
    if (gone.error) goto(`${base}/${id}`, "error", "The resume file could not be deleted.");
    const { error } = await supabase.from("internship_applications").update({ resume_path: "" }).eq("id", id);
    if (error) goto(`${base}/${id}`, "error", "The resume file was deleted but the record could not be updated.");
  }
  await logActivity(admin, "internship_application.resume_deleted", "internship_application", id);
  goto(`${base}/${id}`, "saved");
}

/** Delete an application and its resume file (for example on a privacy request). */
export async function deleteInternshipApplication(fd: FormData) {
  const admin = await requireRole(ACCESS.internshipApplications);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto(base, "error", "That application could not be found.");
  const supabase = await serverClient();
  const { data: row } = await supabase.from("internship_applications").select("resume_path").eq("id", id).maybeSingle();
  if (row?.resume_path) {
    const gone = await supabase.storage.from("resumes").remove([row.resume_path]);
    if (gone.error) goto(`${base}/${id}`, "error", "The resume file could not be deleted, so nothing was removed.");
  }
  const { error } = await supabase.from("internship_applications").delete().eq("id", id);
  if (error) goto(`${base}/${id}`, "error", "The application could not be deleted.");
  await logActivity(admin, "internship_application.delete", "internship_application", id);
  goto(base, "saved");
}

