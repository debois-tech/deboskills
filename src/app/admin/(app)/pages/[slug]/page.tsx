import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, DangerZone, Notice, adminButtonQuiet } from "@/components/admin/ui";
import { PagesForm } from "@/components/admin/PagesForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { pageKind } from "@/lib/admin/site-content-forms";
import { PAGE_DEFAULTS } from "@/lib/page-defaults";
import { serverClient } from "@/lib/supabase/server";
import { resetPage } from "../actions";

export const metadata = { title: "Edit page" };

export default async function EditPagePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.pages);
  const [{ slug }, { saved, error }] = await Promise.all([params, searchParams]);
  const kind = pageKind(slug);
  if (!kind) notFound();
  const { data: row } = await (await serverClient()).from("pages").select("*").eq("slug", kind.slug).maybeSingle();
  const d = PAGE_DEFAULTS[kind.slug];
  const page = { ...kind, title: row?.title ?? d.title, lead: row?.lead ?? d.lead, body: row ? row.body ?? "" : d.body, reviewed: row?.reviewed === true };
  return (
    <>
      <AdminTitle title={kind.label} lead={row ? `Your text is live at ${kind.path}.` : `Showing the standard text. Save to publish your own at ${kind.path}.`} actions={<>
        <Link href={kind.path} target="_blank" rel="noopener noreferrer" className={adminButtonQuiet}>View on website<span className="sr-only"> (opens in a new tab)</span></Link>
        <Link href="/admin/pages" className={adminButtonQuiet}>Back to pages</Link>
      </>} />
      {saved && <Notice kind="ok">Saved. The website shows the change straight away.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <PagesForm key={`${kind.slug}-${saved ?? ""}`} page={page} />
      {row && <DangerZone title="Use the standard text again" button="Restore standard text" action={resetPage} id={kind.slug}>This deletes your saved text for this page, and the website goes back to the standard text.</DangerZone>}
      <div className="h-20" />
    </>
  );
}
