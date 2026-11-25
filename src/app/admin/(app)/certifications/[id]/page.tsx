import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet } from "@/components/admin/ui";
import { CertificationForm } from "@/components/admin/CertificationForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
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
      <CertificationForm key={`${cert.id}-${saved ?? ""}`} cert={cert} media={media} {...choices} />

      <section aria-labelledby="danger" className="mt-14 max-w-4xl border-t-2 border-error pt-6">
        <h2 id="danger" className="text-xl font-extrabold text-error">Delete this certification</h2>
        <p className="mt-2 max-w-2xl text-muted">This removes the certification and its FAQs and unlinks it from programs. Enquiries about it keep their record and the certification name. To hide it without deleting, set its status to Archived instead.</p>
        <form action={deleteCertification} className="mt-4">
          <input type="hidden" name="id" value={cert.id} />
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
          <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">Delete certification</button>
        </form>
      </section>
      <div className="h-20" />
    </>
  );
}
