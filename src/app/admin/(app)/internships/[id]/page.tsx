import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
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
      <DangerZone title="Delete this internship" button="Delete internship" action={deleteInternship} id={internship.id}>This removes the internship and its FAQs. Applications already received keep their record and the internship title. To hide it without deleting, set its status to Archived instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
