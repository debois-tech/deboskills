import { AdminTitle, Notice } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { readStored } from "@/lib/site-settings";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireRole(ACCESS.settings);
  const { saved } = await searchParams;
  const [{ data }, media] = await Promise.all([(await serverClient()).from("site_settings").select("key, value, image_path"), listMediaForPicker()]);
  return (
    <>
      <AdminTitle title="Settings" lead="Contact details, social links and the logo. Changes are live on the website as soon as you save." />
      {saved && <Notice kind="ok">Saved. The website now shows these details.</Notice>}
      <SettingsForm key={saved ?? "x"} stored={readStored(data ?? [])} media={media} />
      <div className="h-20" />
    </>
  );
}
