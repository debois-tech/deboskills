import "server-only";
import { serverClient } from "@/lib/supabase/server";

/** Library images for a picker, newest first. */
export async function listMediaForPicker(): Promise<{ path: string; alt: string }[]> {
  const { data } = await (await serverClient()).from("media_assets").select("path, alt").order("created_at", { ascending: false }).limit(200);
  return (data ?? []) as { path: string; alt: string }[];
}
