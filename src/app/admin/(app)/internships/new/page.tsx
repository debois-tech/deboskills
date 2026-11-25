import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { InternshipForm } from "@/components/admin/InternshipForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";

export const metadata = { title: "New internship" };

export default async function NewInternshipPage() {
  await requireRole(ACCESS.internships);
  return (
    <>
      <AdminTitle title="New internship" lead="It is saved as a draft until you set it to Published." actions={<Link href="/admin/internships" className="text-sm font-semibold underline underline-offset-4">Back to internships</Link>} />
      <InternshipForm />
    </>
  );
}
