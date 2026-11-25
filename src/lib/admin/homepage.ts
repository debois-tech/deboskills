import "server-only";
import { toPayload, type HomeSection } from "@/lib/home-sections";
import { serverClient } from "@/lib/supabase/server";

/**
 * Writes to the homepage draft and live tables. Each is ONE database call (save_homepage_draft, publish_homepage, discard_homepage_draft),
 * so a failure changes nothing. All run as the signed-in admin, so Row Level Security decides who may. They return an error message, or null.
 */
type Err = { code?: string; message: string } | null;
const explain = (e: Err, what: string): string | null => {
  if (!e) return null;
  if (e.code === "42501") return "You do not have permission to change the homepage.";
  if (e.code === "P0002") return "There is no draft to publish.";
  if (e.code === "23514") return "The database refused a section (unknown section or invalid content). Reload the page and try again.";
  return `The homepage ${what} could not be saved: ${e.message}`;
};

export async function saveDraft(sections: HomeSection[]): Promise<string | null> {
  return explain((await (await serverClient()).rpc("save_homepage_draft", { p: toPayload(sections) })).error, "draft");
}

export async function publishDraft(): Promise<string | null> {
  return explain((await (await serverClient()).rpc("publish_homepage")).error, "publish");
}

export async function dropDraft(): Promise<string | null> {
  return explain((await (await serverClient()).rpc("discard_homepage_draft")).error, "draft");
}
