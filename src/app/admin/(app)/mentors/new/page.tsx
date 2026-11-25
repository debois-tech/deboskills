import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { MentorForm } from "@/components/admin/MentorForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { linkChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";

export const metadata = { title: "New mentor" };

export default async function NewMentorPage() {
  await requireRole(ACCESS.mentors);
  const [{ programs }, media] = await Promise.all([linkChoices(), listMediaForPicker()]);
  return (
    <>
      <AdminTitle title="New mentor" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/mentors" className="text-sm font-semibold underline underline-offset-4">Back to mentors</Link>} />
      <MentorForm programs={programs} media={media} />
    </>
  );
}
