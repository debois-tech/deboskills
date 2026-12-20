import Link from "next/link";
import { notFound } from "next/navigation";
import { HomepageSectionForm } from "@/components/admin/HomepageSectionForm";
import { AdminTitle, Notice, adminButtonQuiet } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { listMediaForPicker } from "@/lib/admin/media-query";
import { getHomePickerBundle, getHomepageState, type HomePickerBundle } from "@/lib/data/homepage";
import { HOME_SECTION_LABEL, isHomeKey, isPickerKey, type PickerKey } from "@/lib/home-sections";

export const metadata = { title: "Edit homepage section" };

/** The published items a section can show, as { id, title }. Read as a visitor, so drafts and archived items are never offered. */
function itemsFor(key: PickerKey, b: HomePickerBundle): { id: string; title: string }[] {
  switch (key) {
    case "programs": return b.programs.map((x) => ({ id: x.id, title: x.title }));
    case "certifications": return b.certifications.map((x) => ({ id: x.id, title: x.name }));
    case "internships": return b.internships.map((x) => ({ id: x.id, title: x.title }));
    case "projects": return b.projects.map((x) => ({ id: x.id, title: x.title }));
    case "stories": return b.stories.map((x) => ({ id: x.id, title: x.studentName }));
    case "mentors": return b.mentors.map((x) => ({ id: x.id, title: x.name }));
    case "events": return b.events.map((x) => ({ id: x.id, title: x.title }));
    case "faqs": return b.faqs.flatMap((x) => (x.id ? [{ id: x.id, title: x.question }] : []));
  }
}

export default async function EditHomepageSectionPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.homepage);
  const [{ key }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!isHomeKey(key)) notFound();
  const [{ draft }, bundle, media] = await Promise.all([getHomepageState(), isPickerKey(key) ? getHomePickerBundle() : null, listMediaForPicker()]);
  const section = draft.find((s) => s.key === key);
  if (!section) notFound();
  return (
    <>
      <AdminTitle title={HOME_SECTION_LABEL[key]} lead="Changes are saved to the draft. Publish from the homepage list when you are happy with the preview."
        actions={<><Link href="/admin/homepage/preview" className={adminButtonQuiet}>Preview draft</Link><Link href="/admin/homepage" className={adminButtonQuiet}>Back to homepage</Link></>} />
      {saved && <Notice kind="ok">Saved to the draft. It is not live until you publish.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <HomepageSectionForm key={`${key}-${saved ?? ""}`} section={section} items={isPickerKey(key) && bundle ? itemsFor(key, bundle) : []} media={media} />
      <div className="h-20" />
    </>
  );
}
