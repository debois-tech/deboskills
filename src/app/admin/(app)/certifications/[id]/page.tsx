import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
import { CertificationForm } from "@/components/admin/CertificationForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { getTags } from "@/lib/data/public";
import { certificationFormChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { CERTIFICATION_SELECT, rowToCertification } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteCertification } from "../../catalog-actions";

export const metadata = { title: "Edit certification" };

export default async function EditCertificationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.certifications);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data } = await (await serverClient()).from("certifications").select(CERTIFICATION_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const cert = rowToCertification(data);
  const [media, choices] = await Promise.all([listMediaForPicker(), certificationFormChoices()]);

  return (
    <>
      <AdminTitle title={cert.name} lead={`/certifications/${cert.slug}`}
        actions={<>
          {cert.status === "published" && <Link href={`/certifications/${cert.slug}`} target="_blank" rel="noopener noreferrer" className={adminButtonQuiet}>View on website<span className="sr-only"> (opens in a new tab)</span></Link>}
          <Link href="/admin/certifications" className={adminButtonQuiet}>Back to certifications</Link>
        </>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website for published certifications.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <CertificationForm key={`${cert.id}-${saved ?? ""}`} cert={cert} media={media} tags={await getTags()} {...choices} />

      <DangerZone title="Delete this certification" button="Delete certification" action={deleteCertification} id={cert.id}>This removes the certification and its FAQs and unlinks it from programs. Enquiries about it keep their record and the certification name. A certification that students have access to cannot be deleted. To hide it without deleting, set its status to Archived instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
