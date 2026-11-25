import { AdminTitle, Notice } from "@/components/admin/ui";
import { FaqForm } from "@/components/admin/FaqForm";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "FAQs" };

export default async function FaqsAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireRole(ACCESS.faqs);
  const { saved } = await searchParams;
  const { data } = await (await serverClient()).from("faqs").select("question, answer, is_published").is("program_id", null).is("certification_id", null).is("internship_id", null).is("event_id", null).order("position");
  const initial = (data ?? []).map((f) => ({ question: f.question as string, answer: f.answer as string, isPublished: f.is_published === true }));
  return (
    <>
      <AdminTitle title="Website FAQs" lead="Shown on the home page and the FAQ page. Questions about one program are edited on that program. While this list is empty, the site shows a short default set." />
      {saved && <Notice kind="ok">Saved. The website is updated.</Notice>}
      <FaqForm initial={initial} />
      <div className="h-20" />
    </>
  );
}
