import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { BatchForm } from "@/components/admin/BatchForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "New batch" };

export default async function NewBatchPage({ searchParams }: { searchParams: Promise<{ program?: string }> }) {
  await requireRole(ACCESS.batches);
  const { program = "" } = await searchParams;
  const { data } = await (await serverClient()).from("programs").select("id, title").order("title");
  return (
    <>
      <AdminTitle title="New batch" lead="Shown on its program page only when Show on the website is ticked." actions={<Link href="/admin/batches" className="text-sm font-semibold underline underline-offset-4">Back to batches</Link>} />
      <BatchForm programs={data ?? []} programId={isUuid(program) ? program : undefined} />
    </>
  );
}
