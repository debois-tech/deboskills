import Link from "next/link";
import { HomeView } from "@/components/HomeSections";
import { adminButton, adminButtonQuiet } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { getHomeBundle, getHomepageState } from "@/lib/data/homepage";
import { publishHomepage } from "../actions";

export const metadata = { title: "Preview homepage" };

/** The draft homepage rendered by the same HomeView visitors get, read as the signed-in admin. Never cached, never public. */
export default async function HomepagePreviewPage() {
  await requireRole(ACCESS.homepage);
  const [{ draft, hasDraft }, bundle] = await Promise.all([getHomepageState(), getHomeBundle()]);
  return (
    <>
      <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius)] border-2 border-brand-text px-4 py-3">
        <p className="font-semibold">Preview of the draft, not live.{!hasDraft && <span className="font-normal text-muted"> There is no draft yet, so this is what is live now.</span>}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/homepage" className={adminButtonQuiet}>Back to homepage</Link>
          <form action={publishHomepage}><button type="submit" className={adminButton}>Publish</button></form>
        </div>
      </div>
      <div className="overflow-hidden rounded-[var(--radius)] border border-line">
        <HomeView sections={draft} bundle={bundle} />
      </div>
      <div className="h-16" />
    </>
  );
}
