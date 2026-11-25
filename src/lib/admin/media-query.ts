import "server-only";
import { MEDIA_PATH } from "@/lib/admin/media";
import { serverClient } from "@/lib/supabase/server";

/** Library images for a picker, newest first. */
export async function listMediaForPicker(): Promise<{ path: string; alt: string }[]> {
  const { data } = await (await serverClient()).from("media_assets").select("path, alt").order("created_at", { ascending: false }).limit(200);
  return (data ?? []) as { path: string; alt: string }[];
}

/** Returns an error message when any non-empty path is not in the media library, otherwise null. One query for all paths. */
export async function missingMedia(paths: string[]): Promise<string | null> {
  const wanted = [...new Set(paths.filter(Boolean))];
  if (!wanted.length) return null;
  if (wanted.some((p) => !MEDIA_PATH.test(p))) return "One of the images is not from the media library. Choose it again.";
  const { data, error } = await (await serverClient()).from("media_assets").select("path").in("path", wanted);
  if (error) return "The images could not be checked. Try again.";
  return (data ?? []).length === wanted.length ? null : "One of the images is no longer in the media library. Choose another.";
}
