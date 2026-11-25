"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { goto, refreshPublic, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { parseEventForm } from "@/lib/admin/catalog-forms";
import { missingMedia } from "@/lib/admin/media-query";
import type { ProgramErrors } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { EVENT_PHASES, PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type EventState = { error?: string; errors?: ProgramErrors } | undefined;

export async function saveEvent(_prev: EventState, fd: FormData): Promise<EventState> {
  const admin = await requireRole(ACCESS.events);
  const rawId = str(fd, "id", 40);
  if (rawId && !isUuid(rawId)) return { error: "That event could not be found." };
  const { value: v, errors } = parseEventForm(fd);
  if (Object.keys(errors).length) return { error: "Fix the highlighted fields and save again.", errors };
  const bad = await missingMedia([v.banner]);
  if (bad) return { error: bad, errors: { banner: bad } };

  const row = {
    slug: v.slug, title: v.title, summary: v.summary, description: v.description, type: v.type, mode: v.mode, venue: v.venue, starts_at: v.startsAt, ends_at: v.endsAt,
    agenda: v.agenda, registration_deadline: v.registrationDeadline, capacity: v.capacity, banner_path: v.banner, is_featured: v.isFeatured, phase: v.phase, status: v.status,
    seo_title: v.seoTitle, seo_description: v.seoDescription,
  };
  const id = rawId || randomUUID();
  // The event with its speakers, resources and FAQs is saved by ONE database call, so a failure changes nothing.
  const saved = await (await serverClient()).rpc("save_event", {
    p_id: id,
    p: {
      is_new: !rawId, row, speakers: v.speakers, resources: v.resources,
      faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })),
    },
  });
  if (saved.error) {
    if (saved.error.code === "23505") return { error: "Fix the highlighted fields and save again.", errors: { slug: "Another event already uses that web address." } };
    if (saved.error.code === "42501") return { error: rawId ? "That event was not found (it may have been deleted in another tab), or you do not have permission to change it." : "You do not have permission to create events." };
    return { error: `The event could not be saved: ${saved.error.message}` };
  }
  await logActivity(admin, rawId ? "event.update" : "event.create", "event", id, `${v.title} (${v.status}, ${v.phase})`);
  refreshPublic();
  redirect(`/admin/events/${id}?saved=1`);
}

/** Quick state changes from the list: publish or unpublish, open or close registration, mark completed. */
export async function setEventState(fd: FormData) {
  const admin = await requireRole(ACCESS.events);
  const id = str(fd, "id", 40), status = str(fd, "status", 20), phase = str(fd, "phase", 30);
  if (!isUuid(id)) goto("/admin/events", "error", "That event could not be found.");
  const patch: Record<string, string> = {};
  if (status) { if (!(PROGRAM_STATUSES as readonly string[]).includes(status)) goto("/admin/events", "error", "That change could not be made."); patch.status = status; }
  if (phase) { if (!(EVENT_PHASES as readonly string[]).includes(phase)) goto("/admin/events", "error", "That change could not be made."); patch.phase = phase; }
  if (!Object.keys(patch).length) goto("/admin/events", "error", "That change could not be made.");
  const { data, error } = await (await serverClient()).from("events").update(patch).eq("id", id).select("id");
  if (error || !data?.length) goto("/admin/events", "error", "The event could not be updated.");
  await logActivity(admin, `event.${phase || status}`, "event", id);
  refreshPublic();
  goto("/admin/events", "saved");
}

export async function deleteEvent(fd: FormData) {
  const admin = await requireRole(ACCESS.events);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto("/admin/events", "error", "That event could not be found.");
  const supabase = await serverClient();
  const { data } = await supabase.from("events").select("title").eq("id", id).maybeSingle();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) goto(`/admin/events/${id}`, "error", "The event could not be deleted.");
  await logActivity(admin, "event.delete", "event", id, data?.title ?? "");
  refreshPublic();
  goto("/admin/events", "saved");
}
