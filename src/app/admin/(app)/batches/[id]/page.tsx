import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet } from "@/components/admin/ui";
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

      <section aria-labelledby="danger" className="mt-14 max-w-3xl border-t-2 border-error pt-6">
        <h2 id="danger" className="text-xl font-extrabold text-error">Delete this batch</h2>
        <p className="mt-2 max-w-2xl text-muted">To keep it for your records but stop showing it, untick Show on the website and set the status to Completed or Cancelled instead.</p>
        <form action={deleteBatch} className="mt-4">
          <input type="hidden" name="id" value={batch.id} />
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
          <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">Delete batch</button>
        </form>
      </section>
      <div className="h-20" />
    </>
  );
}
