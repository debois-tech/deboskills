import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminTitle, Notice, adminButtonQuiet } from "@/components/admin/ui";
import { SeoForm } from "@/components/admin/SeoForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { seoPathByKey } from "@/lib/admin/site-content-forms";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Edit SEO" };

export default async function EditSeoPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireRole(ACCESS.seo);
  const [{ key }, { saved }] = await Promise.all([params, searchParams]);
  const target = seoPathByKey(key);
  if (!target) notFound();
  const [{ data: row }, media] = await Promise.all([(await serverClient()).from("seo_overrides").select("*").eq("path", target.path).maybeSingle(), listMediaForPicker()]);
  const seo = { path: target.path, title: row?.title ?? "", description: row?.description ?? "", ogImagePath: row?.og_image_path ?? "", noindex: row?.noindex === true };
  return (
    <>
      <AdminTitle title={target.label} lead={target.path} actions={<Link href="/admin/seo" className={adminButtonQuiet}>Back to SEO</Link>} />
      {saved && <Notice kind="ok">Saved. The website shows the change straight away.</Notice>}
      <SeoForm key={`${target.key}-${saved ?? ""}`} seo={seo} media={media} />
      <div className="h-20" />
    </>
  );
}
