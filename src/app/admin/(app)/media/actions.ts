"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/admin/activity";
import { goto } from "@/lib/admin/action-kit";
import { ACCESS, can, requireRole } from "@/lib/admin/auth";
import { MAX_MEDIA_BYTES, MEDIA_PATH, MEDIA_REFERENCES, sniffImage } from "@/lib/admin/media";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

const back: (kind: "saved" | "error", msg?: string) => never = (kind, msg) => goto("/admin/media", kind, msg);

/** Upload one image. The type is read from the file's own bytes, never from its name; alt text is required. */
export async function uploadMedia(fd: FormData) {
  const admin = await requireRole(ACCESS.media);
  const alt = String(fd.get("alt") ?? "").trim().slice(0, 200);
  const file = fd.get("file");
  if (!alt) back("error", "Describe the image in a few words (alt text) before uploading.");
  if (!(file instanceof File) || file.size === 0) back("error", "Choose an image to upload.");
  const f = file;
  if (f.size > MAX_MEDIA_BYTES) back("error", "The image is over 2 MB. Choose a smaller one.");
  const bytes = await f.arrayBuffer();
  const kind = sniffImage(new Uint8Array(bytes));
  if (!kind) back("error", "The image must be a PNG, JPEG or WebP file.");

  const supabase = await serverClient();
  const path = `${randomUUID()}.${kind.ext}`;
  const up = await supabase.storage.from("media").upload(path, bytes, { contentType: kind.type });
  if (up.error) back("error", `The image could not be uploaded: ${up.error.message}`);
  const row = await supabase.from("media_assets").insert({ path, alt, mime: kind.type, size_bytes: f.size, uploaded_by: admin.userId });
  if (row.error) {
    await supabase.storage.from("media").remove([path]); // do not leave an orphan file behind
    back("error", "The image was uploaded but could not be recorded. Try again.");
  }
  await logActivity(admin, "media.upload", "media", path, alt);
  revalidatePath("/admin/media");
  back("saved");
}

/** Delete one image, but only when nothing uses it. */
export async function deleteMedia(fd: FormData) {
  const admin = await requireRole(ACCESS.media);
  // The in-use check reads as the signed-in user. Only content roles can see every place an image is used (a homepage draft, for one), so only they may delete.
  if (!can(admin, "programsWrite")) back("error", "Only a Super Admin or Content Manager can delete images, because an image may be used somewhere you cannot see.");
  const id = String(fd.get("id") ?? "");
  if (!isUuid(id)) back("error", "That image could not be found.");
  const supabase = await serverClient();
  const { data: asset } = await supabase.from("media_assets").select("path, alt").eq("id", id).maybeSingle();
  if (!asset || !MEDIA_PATH.test(asset.path)) back("error", "That image could not be found.");

  for (const r of MEDIA_REFERENCES) {
    const { count, error } = await supabase.from(r.table).select("*", { count: "exact", head: true }).eq(r.column, asset.path);
    if (error) back("error", "Could not check whether the image is in use. Nothing was deleted.");
    if (count) back("error", `That image is used by ${r.label}. Choose another image there first.`);
  }
  const del = await supabase.from("media_assets").delete().eq("id", id);
  if (del.error) back("error", "The image could not be deleted.");
  const gone = await supabase.storage.from("media").remove([asset.path]); // the row is already gone, so a failure only leaves a file behind
  if (gone.error) console.error("media file not removed:", asset.path, gone.error.message);
  await logActivity(admin, "media.delete", "media", asset.path, asset.alt);
  revalidatePath("/admin/media");
  back("saved");
}
