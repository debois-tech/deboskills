import { AdminTitle, Notice } from "@/components/admin/ui";
import { IntegrationsForm } from "@/components/admin/IntegrationsForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { readStored } from "@/lib/site-settings";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Integrations" };

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireRole(ACCESS.integrations);
  const { saved } = await searchParams;
  const { data } = await (await serverClient()).from("site_settings").select("key, value, image_path");
  return (
    <>
      <AdminTitle title="Integrations" lead="Analytics and the WhatsApp button. Public identifiers only." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      <IntegrationsForm key={saved ?? "x"} stored={readStored(data ?? [])} />
      <div className="h-20" />
    </>
  );
}
