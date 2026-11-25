import Link from "next/link";
import { AdminTitle, Pill, TableWrap, adminButtonQuiet, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { SEO_PATHS } from "@/lib/admin/site-content-forms";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "SEO" };

export default async function SeoAdminPage() {
  await requireRole(ACCESS.seo);
  const { data } = await (await serverClient()).from("seo_overrides").select("path, title, description, og_image_path, noindex");
  const rows = new Map((data ?? []).map((r) => [r.path as string, r as { title: string; description: string; og_image_path: string; noindex: boolean }]));
  return (
    <>
      <AdminTitle title="SEO" lead="Search-engine and sharing text for the fixed pages. Programs, certifications, internships and events have their own SEO fields on their edit pages." />
      <TableWrap label="Pages">
        <table className="w-full min-w-[720px] text-[15px]">
          <thead><tr><th className={th}>Page</th><th className={th}>Overrides</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {SEO_PATHS.map((p) => {
              const r = rows.get(p.path);
              const set = r ? [r.title && "Title", r.description && "Description", r.og_image_path && "Image"].filter(Boolean) as string[] : [];
              return (
                <tr key={p.key}>
                  <td className={td}><p className="font-semibold">{p.label}</p><p className="text-sm text-muted">{p.path}</p></td>
                  <td className={td}>
                    {set.length ? set.join(", ") : <span className="text-muted">None, the page&apos;s own text is used</span>}
                    {r?.noindex && <> <Pill tone="warn">Hidden from search engines</Pill></>}
                  </td>
                  <td className={`${td} whitespace-nowrap`}><Link href={`/admin/seo/${p.key}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {p.label}</span></Link></td>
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
