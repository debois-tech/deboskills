import { AdminTitle, Notice, adminButton, adminButtonQuiet, adminField } from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { deleteTag, saveTag } from "../student-actions";

export const metadata = { title: "Tags" };

export default async function TagsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ADMIN);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("tags").select("id, name").order("position").order("name");
  const tags = (data ?? []) as { id: string; name: string }[];
  return (
    <>
      <AdminTitle title="Tags" lead="Students pick these as interests when they sign up. Put them on programs, events and certifications to show those first." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <form action={saveTag} className="flex max-w-xl items-end gap-3">
        <label className="flex-1 text-sm font-semibold">New tag<input name="name" required maxLength={60} className={`${adminField} font-normal`} /></label>
        <button type="submit" className={adminButton}>Add tag</button>
      </form>
      {tags.length === 0 ? <p className="mt-8 text-muted">No tags yet. Add at least three so students have something to pick at signup.</p> : (
        <ul className="mt-8 grid max-w-4xl gap-3 pb-10 lg:grid-cols-2">
          {tags.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] border border-line bg-wash p-3">
              <form action={saveTag} className="flex min-w-0 flex-1 items-center gap-2">
                <input type="hidden" name="id" value={t.id} />
                <input name="name" defaultValue={t.name} required maxLength={60} aria-label={`Name of tag ${t.name}`} className={`${adminField} !mt-0`} />
                <button type="submit" className={adminButtonQuiet}>Save<span className="sr-only"> {t.name}</span></button>
              </form>
              <details>
                <summary className={`${adminButtonQuiet} cursor-pointer`}>Delete<span className="sr-only"> {t.name}</span></summary>
                <form action={deleteTag} className="mt-2"><input type="hidden" name="id" value={t.id} /><button type="submit" className="min-h-11 text-sm font-semibold text-error underline underline-offset-4">Yes, delete {t.name}</button></form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
