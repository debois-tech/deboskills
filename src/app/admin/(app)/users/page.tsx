import { AdminTitle, Notice, Pill, TableWrap, adminButtonQuiet, adminField, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole, ROLE_LABEL, ROLES } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { updateMember } from "../actions";

export const metadata = { title: "Users" };
type P = { id: string; email: string; full_name: string; role: string; is_active: boolean };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireRole(ACCESS.users);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("profiles").select("id, email, full_name, role, is_active").order("created_at");
  const people = (data ?? []) as P[];
  return (
    <>
      <AdminTitle title="Users" lead="New sign-ins stay inactive until you activate them here. Create people under Authentication > Users in Supabase first." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <TableWrap label="Users">
        <table className="w-full min-w-[720px] text-[15px]">
          <thead><tr><th className={th}>Person</th><th className={th}>Role</th><th className={th}>Access</th><th className={th}><span className="sr-only">Save</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {people.map((p) => {
              const fid = `m-${p.id}`;
              return (
                <tr key={p.id}>
                  <td className={td}><p className="font-semibold">{p.full_name || "No name set"}</p><p className="text-sm text-muted">{p.email}</p></td>
                  <td className={td}>
                    <label htmlFor={`${fid}-role`} className="sr-only">Role for {p.email}</label>
                    <select id={`${fid}-role`} name="role" form={fid} defaultValue={p.role} className={`${adminField} !mt-0 max-w-[14rem]`}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  </td>
                  <td className={td}>
                    <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isActive" form={fid} defaultChecked={p.is_active} className="size-5 accent-[var(--brand)]" />Active<span className="sr-only"> for {p.email}</span></label>
                    {!p.is_active && <Pill>Cannot sign in</Pill>}
                  </td>
                  <td className={td}>
                    <form id={fid} action={updateMember}><input type="hidden" name="id" value={p.id} /><button type="submit" className={adminButtonQuiet}>Save<span className="sr-only"> {p.email}</span>{p.id === admin.userId ? " (you)" : ""}</button></form>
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
