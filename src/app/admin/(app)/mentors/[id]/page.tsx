import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
import { MentorForm } from "@/components/admin/MentorForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { linkChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { MENTOR_SELECT, rowToMentor } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteMentor } from "../actions";

export const metadata = { title: "Edit mentor" };

export default async function EditMentorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.mentors);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data } = await (await serverClient()).from("mentors").select(MENTOR_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const mentor = rowToMentor(data);
  const [{ programs }, media] = await Promise.all([linkChoices(), listMediaForPicker()]);
  return (
    <>
      <AdminTitle title={mentor.name} lead={mentor.designation || undefined} actions={<Link href="/admin/mentors" className={adminButtonQuiet}>Back to mentors</Link>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published mentors.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <MentorForm key={`${mentor.id}-${saved ?? ""}`} mentor={mentor} programs={programs} media={media} />
      <DangerZone title="Delete this mentor" button="Delete mentor" action={deleteMentor} id={mentor.id}>This removes the mentor and their links to programs. To hide them without deleting, set the status to Archived instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
