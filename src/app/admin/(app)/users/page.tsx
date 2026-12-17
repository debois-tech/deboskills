import { AdminTitle, Notice, Pill, TableWrap, adminButtonQuiet, adminField, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole, ROLE_LABEL, ROLES } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { updateMember } from "../actions";

export const metadata = { title: "Users" };
type P = { id: string; email: string; full_name: string; role: string; is_active: boolean };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; q?: string }> }) {
  const admin = await requireRole(ACCESS.users);
  const { saved, error, q = "" } = await searchParams;
  let query = (await serverClient()).from("profiles").select("id, email, full_name, role, is_active").order("created_at", { ascending: false }).limit(100);
  if (q) query = query.ilike("email", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  const { data } = await query;
  const people = (data ?? []) as P[];
  return (
    <>
      <AdminTitle title="Users" lead="Everyone who signs up is a student. Make someone an admin here, or untick Active to block their account." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <form className="mb-6 flex max-w-md items-end gap-3">
        <label className="min-w-0 flex-1 text-sm font-semibold">Search by email<input type="search" name="q" defaultValue={q} className={adminField} /></label>
        <button type="submit" className={adminButtonQuiet}>Search</button>
      </form>
      <TableWrap label="Users">
        <table className="w-full text-[15px] max-md:block md:min-w-[720px]">
          <thead className="max-md:hidden"><tr><th className={th}>Person</th><th className={th}>Role</th><th className={th}>Access</th><th className={th}><span className="sr-only">Save</span></th></tr></thead>
          <tbody className="divide-y divide-line max-md:block">
            {people.map((p) => {
              const fid = `m-${p.id}`;
              return (
                <tr key={p.id} className="max-md:flex max-md:flex-col max-md:gap-3 max-md:p-4">
                  <td className={`${td} max-md:!p-0`}><p className="font-semibold">{p.full_name || "No name set"}{p.id === admin.userId && <span className="font-normal text-muted"> (you)</span>}</p><p className="break-all text-sm text-muted">{p.email}</p></td>
                  <td className={`${td} max-md:!p-0`}>
                    <label htmlFor={`${fid}-role`} className="mb-1 block text-sm font-semibold md:sr-only">Role<span className="sr-only"> for {p.email}</span></label>
                    {/* Keyed: React resets the form after the action, and a select resets to the default it mounted with. */}
                    <select key={p.role} id={`${fid}-role`} name="role" form={fid} defaultValue={p.role} className={`${adminField} !mt-0 md:max-w-[14rem]`}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  </td>
                  <td className={`${td} max-md:!p-0`}>
                    <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isActive" form={fid} defaultChecked={p.is_active} className="size-5 accent-[var(--brand)]" />Active<span className="sr-only"> for {p.email}</span></label>
                    {!p.is_active && <Pill>Cannot sign in</Pill>}
                  </td>
                  <td className={`${td} max-md:!p-0`}>
                    <form id={fid} action={updateMember}><input type="hidden" name="id" value={p.id} /><button type="submit" className={`${adminButtonQuiet} max-md:w-full`}>Save<span className="sr-only"> {p.email}</span></button></form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
