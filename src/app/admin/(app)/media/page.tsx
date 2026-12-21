import Image from "next/image";
import { AdminTitle, Notice, Pill, adminButton, adminButtonQuiet, adminField, adminLabel, dateTime } from "@/components/admin/ui";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { MEDIA_REFERENCES, mediaUrl } from "@/lib/admin/media";
import { serverClient } from "@/lib/supabase/server";
import { deleteMedia, uploadMedia } from "./actions";

export const metadata = { title: "Media library" };
type Asset = { id: string; path: string; alt: string; size_bytes: number; created_at: string };

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ACCESS.media);
  const { saved, error } = await searchParams;
  const supabase = await serverClient();
  const { data } = await supabase.from("media_assets").select("id, path, alt, size_bytes, created_at").order("created_at", { ascending: false });
  const assets = (data ?? []) as Asset[];

  // Which files are in use right now (so the Delete button can say why it is off).
  const used = new Set<string>();
  for (const r of MEDIA_REFERENCES) {
    const { data: refs } = await supabase.from(r.table).select(r.column).not(r.column, "is", null).neq(r.column, "");
    for (const row of (refs ?? []) as unknown as Record<string, string>[]) used.add(row[r.column]);
  }

  return (
    <>
      <AdminTitle title="Media library" lead="Images shared across the site. Upload once, then pick the image on a program or anywhere else that asks for one." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <section aria-labelledby="upload" className="max-w-2xl rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5">
        <h2 id="upload" className="text-lg font-bold">Upload an image</h2>
        <form action={uploadMedia} encType="multipart/form-data" className="mt-5 space-y-5">
          <div>
            <label htmlFor="file" className={adminLabel}>Image *</label>
            <input id="file" name="file" type="file" required accept="image/png,image/jpeg,image/webp" className={`${adminField} file:mr-4 file:rounded-full file:border-0 file:bg-forest-3 file:px-4 file:py-1.5 file:font-semibold file:text-ink`} />
            <p className="mt-1 text-sm text-muted">PNG, JPEG or WebP, up to 2 MB.</p>
          </div>
          <div>
            <label htmlFor="alt" className={adminLabel}>Describe the image *</label>
            <input id="alt" name="alt" required maxLength={200} className={adminField} />
            <p className="mt-1 text-sm text-muted">A short description for people who cannot see it (alt text).</p>
          </div>
          <button type="submit" className={adminButton}>Upload</button>
        </form>
      </section>

      <section aria-labelledby="library" className="mt-14">
        <h2 id="library" className="text-lg font-bold">Library ({assets.length})</h2>
        {assets.length === 0 ? <p className="mt-4 text-muted">No images yet.</p> : (
          <ul className="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {assets.map((a) => (
              <li key={a.id} className="rounded-[var(--radius)] border border-line p-4">
                <Image src={mediaUrl(a.path)} alt={a.alt} width={480} height={270} className="aspect-video w-full rounded-[var(--radius-sm)] object-cover" />
                <p className="mt-3 font-semibold">{a.alt}</p>
                <p className="text-sm text-muted">{(a.size_bytes / 1024).toFixed(0)} KB, {dateTime(a.created_at)}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {used.has(a.path) ? <Pill tone="good">In use</Pill> : (
                    <form action={deleteMedia}><input type="hidden" name="id" value={a.id} /><button type="submit" className={adminButtonQuiet}>Delete<span className="sr-only"> {a.alt}</span></button></form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="h-16" />
    </>
  );
}
