"use server";
import { redirect } from "next/navigation";
import { goto, str } from "@/lib/admin/action-kit";
import { ACCESS, can, requireRole } from "@/lib/admin/auth";
import { updateStatusAndOwner, type Entity } from "@/lib/admin/entity-actions";
import { APPLICATION_STATUS_VALUES } from "@/lib/admin/applications-query";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

const back = (id: string, kind: "saved" | "error", msg = "1"): never => redirect(`/admin/applications/${id}?${kind}=${encodeURIComponent(msg)}`);

const cfg: Pick<Entity, "table" | "noun" | "base" | "access"> = { table: "applications", noun: "application", base: "/admin/applications", access: ACCESS.applications };

/** Change an application's status and (for Super Admin and Admissions Manager) its counsellor. A Counsellor changes status only. */
export async function updateApplication(fd: FormData) {
  return updateStatusAndOwner(cfg, fd, { statuses: APPLICATION_STATUS_VALUES, ownerWord: "counsellor", mayAssign: (a) => can(a, "applicationsAssign") });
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
