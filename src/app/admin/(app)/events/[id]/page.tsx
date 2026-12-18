import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
import { EventForm } from "@/components/admin/EventForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { getTags } from "@/lib/data/public";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { EVENT_SELECT, rowToEvent } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteEvent } from "../actions";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.events);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data } = await (await serverClient()).from("events").select(EVENT_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const event = rowToEvent(data);
  const [media, tags, { data: secret, error: secretError }] = await Promise.all([listMediaForPicker(), getTags(), (await serverClient()).from("event_secrets").select("join_url").eq("event_id", id).maybeSingle()]);
  if (secretError) throw new Error(secretError.message);
  return (
    <>
      <AdminTitle title={event.title} lead={`/events/${event.slug}`} actions={<>
        {event.status === "published" && <Link href={`/events/${event.slug}`} target="_blank" rel="noopener noreferrer" className={adminButtonQuiet}>View on website<span className="sr-only"> (opens in a new tab)</span></Link>}
        <Link href={`/admin/event-registrations?event=${event.id}`} className={adminButtonQuiet}>Registrations</Link>
        <Link href="/admin/events" className={adminButtonQuiet}>Back to events</Link>
      </>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published events.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <EventForm key={`${event.id}-${saved ?? ""}`} event={event} media={media} tags={tags} joinUrl={(secret?.join_url as string | undefined) ?? ""} />
      <DangerZone title="Delete this event" button="Delete event" action={deleteEvent} id={event.id}>This removes the event, its speakers, resources and FAQs. Registrations already received keep their record and the event title. To hide it without deleting, set its status to Archived instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
