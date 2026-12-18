import Link from "next/link";
import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, td, th } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { getHomepageState } from "@/lib/data/homepage";
import { HOME_SECTION_LABEL, sectionFingerprint } from "@/lib/home-sections";
import { discardHomepageDraft, moveSection, publishHomepage, toggleSection } from "./actions";

export const metadata = { title: "Homepage" };

const NOTICE: Record<string, string> = { published: "The homepage is published. Visitors see it now.", discarded: "The draft was discarded. The editor now shows what is live." };

export default async function HomepageAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.homepage);
  const { saved, error } = await searchParams;
  const { draft, live, hasDraft } = await getHomepageState();
  const liveByKey = new Map(live.map((s) => [s.key, sectionFingerprint(s)]));
  const changed = (key: string, fp: string) => liveByKey.get(key as never) !== fp;
  // Order matters too: a reorder changes no section's own content.
  const reordered = draft.map((s) => s.key).join() !== live.map((s) => s.key).join();
  const dirty = hasDraft && (reordered || draft.some((s) => changed(s.key, sectionFingerprint(s))));

  return (
    <>
      <AdminTitle
        title="Homepage"
        lead="Edit the sections into a draft, preview it, then publish. Visitors only ever see the published homepage. A section with nothing to show (no published items, no metrics) is left out of the page."
        actions={<>
          <Link href="/admin/homepage/preview" className={adminButtonQuiet}>Preview draft</Link>
          <form action={publishHomepage}><button type="submit" className={adminButton}>Publish</button></form>
        </>}
      />
      {saved && <Notice kind="ok">{NOTICE[saved] ?? "Saved to the draft. It is not live until you publish."}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <div className="mb-6 flex flex-wrap items-center gap-3 text-[15px]">
        <Pill tone={dirty ? "warn" : "good"}>{dirty ? "Unpublished changes" : "Draft matches live"}</Pill>
        {hasDraft && <form action={discardHomepageDraft}><button type="submit" className={adminButtonQuiet}>Discard draft</button></form>}
      </div>
      <TableWrap label="Homepage sections">
        <table className="w-full text-[15px] max-md:block md:min-w-[820px]">
          <thead className="max-md:hidden"><tr><th className={th}>Order</th><th className={th}>Section</th><th className={th}>Shown</th><th className={th}>Draft</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
          <tbody className="divide-y divide-line max-md:block">
            {draft.map((s, i) => {
              const hero = s.key === "hero";
              const diff = changed(s.key, sectionFingerprint(s));
              return (
                <tr key={s.key} className="max-md:grid max-md:grid-cols-[1.5rem_auto_1fr] max-md:items-center max-md:gap-x-3 max-md:gap-y-3 max-md:p-4">
                  <td className={`${td} max-md:!self-start max-md:!p-0`}>{i + 1}</td>
                  <td className={`${td} max-md:col-span-2 max-md:!p-0`}><p className="font-semibold">{HOME_SECTION_LABEL[s.key]}</p>{hero && <p className="text-sm text-muted">Always first and always shown.</p>}{["certifications", "mentors", "internships", "projects", "stories", "testimonials", "student_projects"].includes(s.key) && <p className="text-sm text-muted">Not a section in the current design, so publishing it shows nothing.</p>}</td>
                  <td className={`${td} max-md:col-start-2 max-md:!p-0`}><Pill tone={s.isEnabled ? "good" : "plain"}>{s.isEnabled ? "Shown" : "Hidden"}</Pill></td>
                  <td className={`${td} max-md:!p-0 max-md:text-sm`}>{diff ? "Changed" : <span className="text-muted">Same as live</span>}</td>
                  <td className={`${td} max-md:col-span-3 max-md:!p-0 md:whitespace-nowrap`}>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/homepage/${s.key}`} className={adminButtonQuiet}>Edit<span className="sr-only"> {HOME_SECTION_LABEL[s.key]}</span></Link>
                      {!hero && (
                        <>
                          <form action={toggleSection}><input type="hidden" name="key" value={s.key} />
                            <button type="submit" className={adminButtonQuiet}>{s.isEnabled ? "Hide" : "Show"}<span className="sr-only"> {HOME_SECTION_LABEL[s.key]}</span></button></form>
                          {i > 1 && <form action={moveSection}><input type="hidden" name="key" value={s.key} /><input type="hidden" name="dir" value="up" />
                            <button type="submit" className={adminButtonQuiet}>Move up<span className="sr-only"> {HOME_SECTION_LABEL[s.key]}</span></button></form>}
                          {i < draft.length - 1 && <form action={moveSection}><input type="hidden" name="key" value={s.key} /><input type="hidden" name="dir" value="down" />
                            <button type="submit" className={adminButtonQuiet}>Move down<span className="sr-only"> {HOME_SECTION_LABEL[s.key]}</span></button></form>}
                        </>
                      )}
                    </div>
                  </td>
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
