import { AdminTitle, Notice, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { deleteCategory, saveCategory } from "./actions";

export const metadata = { title: "Categories" };
type Cat = { id: string; slug: string; name: string; position: number };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.categories);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("program_categories").select("id, slug, name, position").order("position").order("name");
  const cats = (data ?? []) as Cat[];

  return (
    <>
      <AdminTitle title="Categories" lead="Groups for programs, such as AI and ML or Cloud. They become filters on the programs page. Lower numbers come first." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <section aria-labelledby="add" className="max-w-2xl rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5">
        <h2 id="add" className="text-lg font-bold">Add a category</h2>
        <form action={saveCategory} className="mt-5 grid gap-4 sm:grid-cols-[1fr_6rem_auto] sm:items-end">
          <div><label htmlFor="new-name" className={adminLabel}>Name *</label><input id="new-name" name="name" required maxLength={80} className={adminField} /></div>
          <div><label htmlFor="new-position" className={adminLabel}>Order</label><input id="new-position" name="position" type="number" min={0} max={999} defaultValue={cats.length} className={adminField} /></div>
          <button type="submit" className={adminButton}>Add</button>
        </form>
      </section>

      <section aria-labelledby="all" className="mt-14">
        <h2 id="all" className="mb-4 text-lg font-bold">All categories ({cats.length})</h2>
        {cats.length === 0 ? <p className="text-muted">No categories yet.</p> : (
          <TableWrap label="Categories">
            <table className="w-full min-w-[640px] text-[15px]">
              <thead><tr><th className={th}>Name</th><th className={th}>Order</th><th className={th}>Web address</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-line">
                {cats.map((c) => {
                  const fid = `c-${c.id}`;
                  return (
                    <tr key={c.id}>
                      <td className={td}>
                        <label htmlFor={`${fid}-name`} className="sr-only">Name of {c.name}</label>
                        <input id={`${fid}-name`} name="name" form={fid} defaultValue={c.name} required maxLength={80} className={`${adminField} !mt-0`} />
                      </td>
                      <td className={td}>
                        <label htmlFor={`${fid}-pos`} className="sr-only">Order of {c.name}</label>
                        <input id={`${fid}-pos`} name="position" form={fid} type="number" min={0} max={999} defaultValue={c.position} className={`${adminField} !mt-0 w-24`} />
                      </td>
                      <td className={`${td} font-mono text-sm text-muted`}>{c.slug}</td>
                      <td className={`${td} whitespace-nowrap`}>
                        <form id={fid} action={saveCategory} className="inline"><input type="hidden" name="id" value={c.id} /><button type="submit" className={adminButtonQuiet}>Save<span className="sr-only"> {c.name}</span></button></form>{" "}
                        <form action={deleteCategory} className="inline"><input type="hidden" name="id" value={c.id} /><button type="submit" className={adminButtonQuiet}>Delete<span className="sr-only"> {c.name}</span></button></form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </section>
      <div className="h-16" />
    </>
  );
}
