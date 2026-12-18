import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { CertificationForm } from "@/components/admin/CertificationForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { getTags } from "@/lib/data/public";
import { certificationFormChoices } from "@/lib/admin/catalog-query";
import { listMediaForPicker } from "@/lib/admin/media-query";

export const metadata = { title: "New certification" };

export default async function NewCertificationPage() {
  await requireRole(ACCESS.certifications);
  const [media, choices] = await Promise.all([listMediaForPicker(), certificationFormChoices()]);
  return (
    <>
      <AdminTitle title="New certification" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/certifications" className="text-sm font-semibold underline underline-offset-4">Back to certifications</Link>} />
      <CertificationForm media={media} tags={await getTags()} {...choices} />
    </>
  );
}
