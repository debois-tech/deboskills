import { AdminTitle, Notice } from "@/components/admin/ui";
import { FormsForm } from "@/components/admin/FormsForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { FORM_KEYS } from "@/lib/admin/site-content-forms";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Forms" };

export default async function FormsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireRole(ACCESS.forms);
  const { saved } = await searchParams;
  const { data } = await (await serverClient()).from("form_settings").select("form_key, is_enabled, confirmation_message, notify_emails");
  const rows = new Map((data ?? []).map((r) => [r.form_key as string, r]));
  return (
    <>
      <AdminTitle title="Forms" lead="Switch each public form on or off, set the message visitors see after sending, and choose who is emailed. The fields of each form are fixed." />
      <div className="admin-narrow space-y-8">
        {FORM_KEYS.map((k) => {
          const r = rows.get(k.key);
          return (
            <section key={k.key} id={`form-${k.key}`} aria-labelledby={`h-${k.key}`} className="scroll-mt-6 rounded-[var(--radius)] border border-line bg-wash/40 p-5 sm:p-6">
              <h2 id={`h-${k.key}`} className="text-base font-bold">{k.label}</h2>
              <p className="mt-1 text-sm text-muted">{k.note}</p>
              {saved === k.key && <div className="mt-4"><Notice kind="ok">Saved. It applies to the next submission.</Notice></div>}
              <div className="mt-5">
                <FormsForm key={`${k.key}-${saved === k.key ? "saved" : ""}`} form={{
                  key: k.key, label: k.label, note: k.note, isEnabled: r ? r.is_enabled !== false : true,
                  confirmationMessage: r?.confirmation_message ?? "", notifyEmails: Array.isArray(r?.notify_emails) ? (r!.notify_emails as string[]) : [],
                }} />
              </div>
            </section>
          );
        })}
      </div>
      <div className="h-16" />
    </>
  );
}
