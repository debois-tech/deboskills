import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
import { ProgramForm } from "@/components/admin/ProgramForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { programFormChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { PROGRAM_SELECT, rowToProgram } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteProgram } from "../../actions";

export const metadata = { title: "Edit program" };

export default async function EditProgramPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.programsWrite);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data } = await (await serverClient()).from("programs").select(PROGRAM_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const program = rowToProgram(data);
  const [media, choices] = await Promise.all([listMediaForPicker(), programFormChoices()]);

  return (
    <>
      <AdminTitle title={program.title} lead={`/programs/${program.slug}`}
        actions={<>
          {program.status === "published" && <Link href={`/programs/${program.slug}`} target="_blank" rel="noopener noreferrer" className={adminButtonQuiet}>View on website<span className="sr-only"> (opens in a new tab)</span></Link>}
          <Link href="/admin/programs" className={adminButtonQuiet}>Back to programs</Link>
        </>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published programs.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <ProgramForm key={`${program.id}-${saved ?? ""}`} program={program} media={media} {...choices} />

      <DangerZone title="Delete this program" button="Delete program" action={deleteProgram} id={program.id}>This removes the program, its modules, batches and FAQs for good. Leads keep their record but lose the link to this program. To hide a program without deleting it, set its status to Archived instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
