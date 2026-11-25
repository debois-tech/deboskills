import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet, DangerZone } from "@/components/admin/ui";
import { BatchForm } from "@/components/admin/BatchForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { rowToBatch } from "@/lib/data/map";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";
import { deleteBatch } from "../../catalog-actions";

export const metadata = { title: "Edit batch" };

export default async function EditBatchPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.batches);
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await serverClient();
  const [{ data }, programs] = await Promise.all([supabase.from("batches").select("*").eq("id", id).maybeSingle(), supabase.from("programs").select("id, title").order("title")]);
  if (!data) notFound();
  const batch = { ...rowToBatch(data), isPublished: data.is_published === true, programId: String(data.program_id) };

  return (
    <>
      <AdminTitle title={batch.code || "Batch"} lead={(programs.data ?? []).find((p) => p.id === batch.programId)?.title}
        actions={<Link href="/admin/batches" className={adminButtonQuiet}>Back to batches</Link>} />
      {saved && <Notice kind="ok">Saved. Changes are live on the website.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <BatchForm key={`${batch.id}-${saved ?? ""}`} batch={batch} programs={programs.data ?? []} />

      <DangerZone title="Delete this batch" button="Delete batch" action={deleteBatch} id={batch.id} className="mt-14 max-w-3xl">To keep it for your records but stop showing it, untick Show on the website and set the status to Completed or Cancelled instead.</DangerZone>
      <div className="h-20" />
    </>
  );
}
