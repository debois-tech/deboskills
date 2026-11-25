import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet } from "@/components/admin/ui";
import { InternshipForm } from "@/components/admin/InternshipForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { INTERNSHIP_SELECT, rowToInternship } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteInternship } from "../actions";

export const metadata = { title: "Edit internship" };

export default async function EditInternshipPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.internships);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data } = await (await serverClient()).from("internships").select(INTERNSHIP_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const internship = rowToInternship(data);
  return (
    <>
      <AdminTitle title={internship.title} lead={`/internships/${internship.slug}`} actions={<>
        {internship.status === "published" && <Link href={`/internships/${internship.slug}`} target="_blank" rel="noopener noreferrer" className={adminButtonQuiet}>View on website<span className="sr-only"> (opens in a new tab)</span></Link>}
        <Link href="/admin/internships" className={adminButtonQuiet}>Back to internships</Link>
      </>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published internships.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <InternshipForm key={`${internship.id}-${saved ?? ""}`} internship={internship} />
      <section aria-labelledby="danger" className="mt-14 max-w-4xl border-t-2 border-error pt-6">
        <h2 id="danger" className="text-xl font-extrabold text-error">Delete this internship</h2>
        <p className="mt-2 max-w-2xl text-muted">This removes the internship and its FAQs. Applications already received keep their record and the internship title. To hide it without deleting, set its status to Archived instead.</p>
        <form action={deleteInternship} className="mt-4">
          <input type="hidden" name="id" value={internship.id} />
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
          <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">Delete internship</button>
        </form>
      </section>
      <div className="h-20" />
    </>
  );
}
