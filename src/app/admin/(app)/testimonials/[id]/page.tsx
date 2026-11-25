import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
import { StoryForm } from "@/components/admin/StoryForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { linkChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { STORY_SELECT, rowToStory } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteStory } from "../actions";

export const metadata = { title: "Edit story" };

export default async function EditStoryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.stories);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data } = await (await serverClient()).from("testimonials").select(STORY_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const story = rowToStory(data);
  const [{ programs, batches }, media] = await Promise.all([linkChoices(true), listMediaForPicker()]);
  return (
    <>
      <AdminTitle title={story.studentName} actions={<Link href="/admin/testimonials" className={adminButtonQuiet}>Back to stories</Link>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published stories.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <StoryForm key={`${story.id}-${saved ?? ""}`} story={story} programs={programs} batches={batches} media={media} />
      <DangerZone title="Delete this story" button="Delete story" action={deleteStory} id={story.id}>This removes the story for good. To hide it without deleting, set the status to Archived instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
