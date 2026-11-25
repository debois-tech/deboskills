"use server";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { goto, str } from "@/lib/admin/action-kit";
import { ACCESS, can, requireRole } from "@/lib/admin/auth";
import { APPLICATION_STATUS_VALUES } from "@/lib/admin/applications-query";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

const back = (id: string, kind: "saved" | "error", msg = "1"): never => redirect(`/admin/applications/${id}?${kind}=${encodeURIComponent(msg)}`);

/** Change an application's status and (for Super Admin and Admissions Manager) its counsellor. The history entry is written by the database. */
export async function updateApplication(fd: FormData) {
  const admin = await requireRole(ACCESS.applications);
  const id = str(fd, "id", 40), status = str(fd, "status", 40), assignee = str(fd, "assignedTo", 40);
  if (!isUuid(id)) goto("/admin/applications", "error", "That application could not be found.");
  if (!(APPLICATION_STATUS_VALUES as readonly string[]).includes(status)) back(id, "error", "Choose a status from the list.");
  if (assignee && !isUuid(assignee)) back(id, "error", "Choose a counsellor from the list.");
  // A Counsellor changes status only (the database refuses anything else from them).
  const canAssign = can(admin, "applicationsAssign");
  const { data, error } = await (await serverClient()).from("applications").update(canAssign ? { status, assigned_to: assignee || null } : { status }).eq("id", id).select("id");
  if (error || !data?.length) back(id, "error", "The application could not be updated.");
  await logActivity(admin, canAssign ? "application.update" : "application.status", "application", id, status);
  back(id, "saved");
}

export async function addApplicationNote(fd: FormData) {
  const admin = await requireRole(ACCESS.applications);
  const id = str(fd, "id", 40), body = str(fd, "body", 4000);
  if (!isUuid(id)) goto("/admin/applications", "error", "That application could not be found.");
  if (!body) back(id, "error", "Write a note before adding it.");
  const { error } = await (await serverClient()).from("application_events").insert({ application_id: id, actor_id: admin.userId, kind: "note", detail: body });
  if (error) back(id, "error", "The note could not be added.");
  back(id, "saved");
}
