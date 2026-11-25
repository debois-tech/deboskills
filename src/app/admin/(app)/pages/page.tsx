import Link from "next/link";
import { AdminTitle, Pill, TableWrap, adminButtonQuiet, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { PAGE_KINDS } from "@/lib/admin/site-content-forms";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Pages" };

export default async function PagesAdminPage() {
  await requireRole(ACCESS.pages);
  const { data } = await (await serverClient()).from("pages").select("slug, updated_at, reviewed");
  const saved = new Map((data ?? []).map((r) => [r.slug as string, r as { updated_at: string; reviewed: boolean }]));
  return (
    <>
      <AdminTitle title="Pages" lead="The text of About, Privacy Policy and Terms. Until you save your own text, the website shows the standard text." />
      <TableWrap label="Pages">
        <table className="w-full min-w-[640px] text-[15px]">
          <thead><tr><th className={th}>Page</th><th className={th}>Text</th><th className={th}>Last saved</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {PAGE_KINDS.map((p) => {
              const row = saved.get(p.slug);
              return (
                <tr key={p.slug}>
                  <td className={td}><p className="font-semibold">{p.label}</p><p className="text-sm text-muted">{p.path}</p></td>
                  <td className={td}>
                    <Pill tone={row ? "good" : "plain"}>{row ? "Your text" : "Standard text"}</Pill>
                    {p.legal && <> <Pill tone={row?.reviewed ? "good" : "warn"}>{row?.reviewed ? "Reviewed" : "Draft notice shown"}</Pill></>}
                  </td>
                  <td className={td}>{row ? dateTime(row.updated_at) : <span className="text-muted">Never</span>}</td>
                  <td className={`${td} whitespace-nowrap`}><Link href={`/admin/pages/${p.slug}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {p.label}</span></Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>
      <div className="h-16" />
    </>
  );
}
