import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet } from "@/components/admin/ui";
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

      <section aria-labelledby="danger" className="mt-14 max-w-4xl border-t-2 border-error pt-6">
        <h2 id="danger" className="text-xl font-extrabold text-error">Delete this program</h2>
        <p className="mt-2 max-w-2xl text-muted">This removes the program, its modules, batches and FAQs for good. Leads keep their record but lose the link to this program. To hide a program without deleting it, set its status to Archived instead.</p>
        <form action={deleteProgram} className="mt-4">
          <input type="hidden" name="id" value={program.id} />
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
          <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">Delete program</button>
        </form>
      </section>
      <div className="h-20" />
    </>
  );
}
