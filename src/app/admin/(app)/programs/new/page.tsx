import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { ProgramForm } from "@/components/admin/ProgramForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { listMediaForPicker } from "@/lib/admin/media-query";

export const metadata = { title: "New program" };

export default async function NewProgramPage() {
  await requireRole(ACCESS.programsWrite);
  return (
    <>
      <AdminTitle title="New program" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/programs" className="text-sm font-semibold underline underline-offset-4">Back to programs</Link>} />
      <ProgramForm media={await listMediaForPicker()} />
    </>
  );
}
