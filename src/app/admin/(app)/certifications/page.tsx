import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, dateTime, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";
import { setCertificationStatus } from "../catalog-actions";

export const metadata = { title: "Certifications" };
type Row = { id: string; slug: string; name: string; status: string; is_featured: boolean; updated_at: string; certification_providers: { name: string } | null };

export default async function CertificationsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.certifications);
  const { saved, error } = await searchParams;
  const { data } = await (await serverClient()).from("certifications").select("id, slug, name, status, is_featured, updated_at, certification_providers(name)").order("updated_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <AdminTitle title="Certifications" lead="External credentials and the preparation DeboSkills offers. Only Published certifications appear on the website."
        actions={<Link href="/admin/certifications/new" className={adminButton}>New certification</Link>} />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {rows.length === 0 ? <p className="max-w-xl border-t-2 border-ink pt-6 text-lg text-muted">No certifications yet. Add a provider first, then the certification.</p> : (
        <TableWrap label="Certifications">
          <table className="w-full min-w-[760px] text-[15px]">
            <thead><tr><th className={th}>Certification</th><th className={th}>Provider</th><th className={th}>Status</th><th className={th}>Last changed</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className={td}><p className="font-semibold">{c.name}{c.is_featured && <span className="ml-2"><Pill tone="good">Featured</Pill></span>}</p><p className="font-mono text-xs text-muted">/certifications/{c.slug}</p></td>
                  <td className={td}>{c.certification_providers?.name ?? <span className="text-muted">None</span>}</td>
                  <td className={td}><Pill tone={c.status === "published" ? "good" : "plain"}>{c.status[0].toUpperCase() + c.status.slice(1)}</Pill></td>
                  <td className={td}>{dateTime(c.updated_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/certifications/${c.id}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {c.name}</span></Link>
                      <form action={setCertificationStatus}>
                        <input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value={c.status === "published" ? "draft" : "published"} />
                        <button type="submit" className={adminButtonQuiet}>{c.status === "published" ? "Unpublish" : "Publish"}<span className="sr-only"> {c.name}</span></button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <div className="h-16" />
    </>
  );
}
