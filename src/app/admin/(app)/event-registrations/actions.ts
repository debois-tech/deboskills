"use server";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { goto, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { isUuid } from "@/lib/ids";
import { REGISTRATION_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

/** Back to the list, keeping the event filter the admin was looking at, with a saved or error notice. */
const back: (event: string, kind: "saved" | "error", msg?: string) => never = (event, kind, msg = "1") =>
  redirect(`/admin/event-registrations?${isUuid(event) ? `event=${event}&` : ""}${kind}=${encodeURIComponent(msg)}`);

export async function setRegistrationStatus(fd: FormData) {
  const admin = await requireRole(ACCESS.eventRegistrations);
  const id = str(fd, "id", 40), status = str(fd, "status", 20), event = str(fd, "event", 40);
  if (!isUuid(id) || !(REGISTRATION_STATUSES as readonly string[]).includes(status)) goto("/admin/event-registrations", "error", "That change could not be made.");
  const { data, error } = await (await serverClient()).from("event_registrations").update({ status }).eq("id", id).select("id");
  if (error?.message === "full") back(event, "error", "The event is full, so this registration cannot be restored.");
  if (error?.code === "23505") back(event, "error", "This person has registered again, so there is nothing to restore.");
  if (error || !data?.length) back(event, "error", "The registration could not be updated.");
  await logActivity(admin, `event_registration.${status}`, "event_registration", id);
  back(event, "saved");
}

export async function deleteRegistration(fd: FormData) {
  const admin = await requireRole(ACCESS.eventRegistrations);
  const id = str(fd, "id", 40), event = str(fd, "event", 40);
  if (!isUuid(id)) goto("/admin/event-registrations", "error", "That registration could not be found.");
  const { error } = await (await serverClient()).from("event_registrations").delete().eq("id", id);
  if (error) back(event, "error", "The registration could not be deleted.");
  await logActivity(admin, "event_registration.delete", "event_registration", id);
  back(event, "saved");
}
