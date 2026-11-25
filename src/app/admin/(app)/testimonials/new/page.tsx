import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { StoryForm } from "@/components/admin/StoryForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { linkChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";

export const metadata = { title: "New story" };

export default async function NewStoryPage() {
  await requireRole(ACCESS.stories);
  const [{ programs, batches }, media] = await Promise.all([linkChoices(true), listMediaForPicker()]);
  return (
    <>
      <AdminTitle title="New story" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/testimonials" className="text-sm font-semibold underline underline-offset-4">Back to stories</Link>} />
      <StoryForm programs={programs} batches={batches} media={media} />
    </>
  );
}
