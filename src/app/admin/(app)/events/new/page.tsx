import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { EventForm } from "@/components/admin/EventForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { getTags } from "@/lib/data/public";
import { listMediaForPicker } from "@/lib/admin/media-query";

export const metadata = { title: "New event" };

export default async function NewEventPage() {
  await requireRole(ACCESS.events);
  return (
    <>
      <AdminTitle title="New event" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/events" className="text-sm font-semibold underline underline-offset-4">Back to events</Link>} />
      <EventForm media={await listMediaForPicker()} tags={await getTags()} />
    </>
  );
}
