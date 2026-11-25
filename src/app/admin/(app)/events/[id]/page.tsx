import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet } from "@/components/admin/ui";
import { EventForm } from "@/components/admin/EventForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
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
  const media = await listMediaForPicker();
  return (
    <>
      <AdminTitle title={event.title} lead={`/events/${event.slug}`} actions={<>
        {event.status === "published" && <Link href={`/events/${event.slug}`} target="_blank" rel="noopener noreferrer" className={adminButtonQuiet}>View on website<span className="sr-only"> (opens in a new tab)</span></Link>}
        <Link href={`/admin/event-registrations?event=${event.id}`} className={adminButtonQuiet}>Registrations</Link>
        <Link href="/admin/events" className={adminButtonQuiet}>Back to events</Link>
      </>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published events.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <EventForm key={`${event.id}-${saved ?? ""}`} event={event} media={media} />
      <section aria-labelledby="danger" className="mt-14 max-w-4xl border-t-2 border-error pt-6">
        <h2 id="danger" className="text-xl font-extrabold text-error">Delete this event</h2>
        <p className="mt-2 max-w-2xl text-muted">This removes the event, its speakers, resources and FAQs. Registrations already received keep their record and the event title. To hide it without deleting, set its status to Archived instead.</p>
        <form action={deleteEvent} className="mt-4">
          <input type="hidden" name="id" value={event.id} />
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
          <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">Delete event</button>
        </form>
      </section>
      <div className="h-20" />
    </>
  );
}
