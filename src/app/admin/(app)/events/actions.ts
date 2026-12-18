"use server";
import { ACCESS } from "@/lib/admin/auth";
import { parseEventForm } from "@/lib/admin/catalog-forms";
import { deleteEntity, saveEntity, setEntityState, type Entity, type EntityState } from "@/lib/admin/entity-actions";
import { missingMedia } from "@/lib/admin/media-query";
import { EVENT_PHASES, PROGRAM_STATUSES } from "@/lib/data/types";

export type EventState = EntityState;

const cfg: Entity = { table: "events", noun: "event", base: "/admin/events", access: ACCESS.events, labelCol: "title" };

export async function saveEvent(_prev: EventState, fd: FormData): Promise<EventState> {
  return saveEntity(cfg, fd, async (fd) => {
    const { value: v, errors } = parseEventForm(fd);
    if (Object.keys(errors).length) return { errors };
    const bad = await missingMedia([v.banner]);
    if (bad) return { error: bad, errors: { banner: bad } };
    const row = {
      slug: v.slug, title: v.title, summary: v.summary, description: v.description, type: v.type, mode: v.mode, venue: v.venue, starts_at: v.startsAt, ends_at: v.endsAt,
      agenda: v.agenda, registration_deadline: v.registrationDeadline, capacity: v.capacity, banner_path: v.banner, is_featured: v.isFeatured, phase: v.phase, status: v.status,
      seo_title: v.seoTitle, seo_description: v.seoDescription, tag_ids: v.tagIds, is_paid: v.isPaid, price: v.price,
    };
    // The event with its speakers, resources and FAQs is saved by ONE database call, so a failure changes nothing.
    return {
      rpc: "save_event",
      payload: { row, join_url: v.joinUrl, speakers: v.speakers, resources: v.resources, faqs: v.faqs.map((f) => ({ question: f.question, answer: f.answer, is_published: f.isPublished })) },
      summary: `${v.title} (${v.status}, ${v.phase})`,
    };
  });
}

/** Quick state changes from the list: publish or unpublish, open or close registration, mark completed. */
export async function setEventState(fd: FormData) {
  return setEntityState(cfg, fd, { status: PROGRAM_STATUSES, phase: EVENT_PHASES });
}

export async function deleteEvent(fd: FormData) {
  return deleteEntity(cfg, fd);
}
