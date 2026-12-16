import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { ProgramForm } from "@/components/admin/ProgramForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { getTags } from "@/lib/data/public";
import { programFormChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";

export const metadata = { title: "New program" };

export default async function NewProgramPage() {
  await requireRole(ACCESS.programsWrite);
  const [media, choices] = await Promise.all([listMediaForPicker(), programFormChoices()]);
  return (
    <>
      <AdminTitle title="New program" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/programs" className="text-sm font-semibold underline underline-offset-4">Back to programs</Link>} />
      <ProgramForm media={media} tags={await getTags()} {...choices} />
    </>
  );
}
