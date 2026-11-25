import { AdminTitle, Notice, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { deleteProvider, saveProvider } from "../catalog-actions";

export const metadata = { title: "Certification providers" };
type Row = { id: string; slug: string; name: string; website_url: string; position: number };

export default async function ProvidersPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.providers);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("certification_providers").select("id, slug, name, website_url, position").order("position").order("name");
  const rows = (data ?? []) as Row[];

  return (
    <>
      <AdminTitle title="Certification providers" lead="Who issues each certification, such as Amazon Web Services or Microsoft. Certification pages always name the provider as the issuer." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <section aria-labelledby="add" className="max-w-3xl border-t-2 border-ink pt-6">
        <h2 id="add" className="text-xl font-extrabold">Add a provider</h2>
        <form action={saveProvider} className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_6rem_auto] sm:items-end">
          <div><label htmlFor="new-name" className={adminLabel}>Name *</label><input id="new-name" name="name" required maxLength={80} className={adminField} /></div>
          <div><label htmlFor="new-url" className={adminLabel}>Website</label><input id="new-url" name="websiteUrl" type="url" maxLength={300} className={adminField} placeholder="https://" /></div>
          <div><label htmlFor="new-pos" className={adminLabel}>Order</label><input id="new-pos" name="position" type="number" min={0} max={999} defaultValue={rows.length} className={adminField} /></div>
          <button type="submit" className={adminButton}>Add</button>
        </form>
      </section>

      <section aria-labelledby="all" className="mt-14">
        <h2 id="all" className="mb-4 text-xl font-extrabold">All providers ({rows.length})</h2>
        {rows.length === 0 ? <p className="text-muted">No providers yet.</p> : (
          <TableWrap label="Certification providers">
            <table className="w-full min-w-[760px] text-[15px]">
              <thead><tr><th className={th}>Name</th><th className={th}>Website</th><th className={th}>Order</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => {
                  const fid = `p-${r.id}`;
                  return (
                    <tr key={r.id}>
                      <td className={td}><label htmlFor={`${fid}-name`} className="sr-only">Name of {r.name}</label><input id={`${fid}-name`} name="name" form={fid} defaultValue={r.name} required maxLength={80} className={`${adminField} !mt-0`} /></td>
                      <td className={td}><label htmlFor={`${fid}-url`} className="sr-only">Website of {r.name}</label><input id={`${fid}-url`} name="websiteUrl" form={fid} type="url" defaultValue={r.website_url} maxLength={300} className={`${adminField} !mt-0`} /></td>
                      <td className={td}><label htmlFor={`${fid}-pos`} className="sr-only">Order of {r.name}</label><input id={`${fid}-pos`} name="position" form={fid} type="number" min={0} max={999} defaultValue={r.position} className={`${adminField} !mt-0 w-24`} /></td>
                      <td className={`${td} whitespace-nowrap`}>
                        <form id={fid} action={saveProvider} className="inline"><input type="hidden" name="id" value={r.id} /><button type="submit" className={adminButtonQuiet}>Save<span className="sr-only"> {r.name}</span></button></form>{" "}
                        <form action={deleteProvider} className="inline"><input type="hidden" name="id" value={r.id} /><button type="submit" className={adminButtonQuiet}>Delete<span className="sr-only"> {r.name}</span></button></form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </section>
      <p className="mt-6 max-w-xl text-sm text-muted">Deleting a provider keeps its certifications; they just lose the provider name until you set another.</p>
      <div className="h-16" />
    </>
  );
}
