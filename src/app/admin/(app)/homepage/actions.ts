"use server";
import { logActivity } from "@/lib/admin/activity";
import { goto, refreshPublic, str } from "@/lib/admin/action-kit";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import type { EntityState } from "@/lib/admin/entity-actions";
import { dropDraft, publishDraft, saveDraft } from "@/lib/admin/homepage";
import { readSectionForm } from "@/lib/admin/homepage-form";
import { missingMedia } from "@/lib/admin/media-query";
import { getHomepageState } from "@/lib/data/homepage";
import { isHomeKey } from "@/lib/home-sections";

export type SectionState = EntityState;
const HOME = "/admin/homepage";
const FIX = "Fix the highlighted fields and save again.";

/** Save one section into the DRAFT. Nothing a visitor sees changes until the draft is published (and no public page is refreshed here). */
export async function saveSection(_prev: SectionState, fd: FormData): Promise<SectionState> {
  const admin = await requireRole(ACCESS.homepage);
  const key = str(fd, "key", 20);
  if (!isHomeKey(key)) return { error: "That homepage section could not be found." };
  const { content, imagePath, errors } = readSectionForm(key, fd);
  if (Object.keys(errors).length) return { error: FIX, errors };
  const bad = await missingMedia([imagePath]);
  if (bad) return { error: bad, errors: { image: bad } };

  const { draft } = await getHomepageState();
  const failed = await saveDraft(draft.map((s) => (s.key === key ? { ...s, content, imagePath } : s)));
  if (failed) return { error: failed };
  await logActivity(admin, "homepage.draft", "homepage", key, `Saved the ${key} section to the draft`);
  goto(`${HOME}/${key}`, "saved");
}

/** Show or hide a section (in the draft). The hero cannot be hidden: the page needs its heading. */
export async function toggleSection(fd: FormData) {
  const admin = await requireRole(ACCESS.homepage);
  const key = str(fd, "key", 20);
  if (!isHomeKey(key) || key === "hero") goto(HOME, "error", "That section cannot be hidden.");
  const { draft } = await getHomepageState();
  const next = draft.map((s) => (s.key === key ? { ...s, isEnabled: !s.isEnabled } : s));
  const failed = await saveDraft(next);
  if (failed) goto(HOME, "error", failed);
  await logActivity(admin, "homepage.draft", "homepage", key, `${next.find((s) => s.key === key)?.isEnabled ? "Showed" : "Hid"} the ${key} section in the draft`);
  goto(HOME, "saved");
}

/** Move a section one place up or down (in the draft). The hero always stays first. */
export async function moveSection(fd: FormData) {
  const admin = await requireRole(ACCESS.homepage);
  const key = str(fd, "key", 20), dir = str(fd, "dir", 4);
  if (!isHomeKey(key) || key === "hero" || (dir !== "up" && dir !== "down")) goto(HOME, "error", "That section cannot be moved.");
  const { draft } = await getHomepageState();
  const next = [...draft], i = next.findIndex((s) => s.key === key), j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 1 || j >= next.length) goto(HOME, "saved"); // already at an end; the hero (index 0) is never passed
  [next[i], next[j]] = [next[j], next[i]];
  const failed = await saveDraft(next);
  if (failed) goto(HOME, "error", failed);
  await logActivity(admin, "homepage.draft", "homepage", key, `Moved the ${key} section ${dir} in the draft`);
  goto(HOME, "saved");
}

/** Make the draft the live homepage (all or nothing), then refresh the public pages. With no draft yet, what is shown now is published as it is. */
export async function publishHomepage() {
  const admin = await requireRole(ACCESS.homepage);
  const { draft, hasDraft } = await getHomepageState();
  const failed = (hasDraft ? null : await saveDraft(draft)) ?? (await publishDraft());
  if (failed) goto(HOME, "error", failed);
  await logActivity(admin, "homepage.publish", "homepage", "", "Published the homepage");
  refreshPublic();
  goto(HOME, "saved", "published");
}

/** Throw the draft away; the editor starts again from what is live. */
export async function discardHomepageDraft() {
  const admin = await requireRole(ACCESS.homepage);
  const failed = await dropDraft();
  if (failed) goto(HOME, "error", failed);
  await logActivity(admin, "homepage.discard", "homepage", "", "Discarded the homepage draft");
  goto(HOME, "saved", "discarded");
}
