"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { getTags } from "@/lib/data/public";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

/** What a student can do. Each action re-checks the session; the database functions it calls check again and act only on that person. */
/** `values` and `picked` put a failed form back as it was (React resets forms after an action). */
export type ActionState = { error?: string; notice?: string; values?: Record<string, string>; picked?: string[] } | undefined;
const field = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function setLessonDone(fd: FormData): Promise<void> {
  await requireRole(ROLES);
  const id = field(fd, "id"), slug = field(fd, "slug"), lesson = field(fd, "lesson"), next = field(fd, "next");
  if (!isUuid(id) || !/^[a-z0-9-]+$/.test(slug)) redirect("/account");
  const done = field(fd, "done") === "1";
  const { error } = await (await serverClient()).rpc("mark_lesson", { p_program: id, p_lesson: lesson, p_done: done });
  if (error) console.error("setLessonDone", error.message);
  revalidatePath(`/learn/${slug}`);
  redirect(`/learn/${slug}?lesson=${encodeURIComponent(!error && done && next ? next : lesson)}`);
}

export async function saveProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole(ROLES);
  const values = Object.fromEntries(["full_name", "phone", "city", "state", "country"].map((k) => [k, field(fd, k).trim()]));
  const tags = await getTags();
  const picked = fd.getAll("interest_ids").map(String).filter((id) => isUuid(id) && tags.some((t) => t.id === id));
  if (!values.full_name) return { error: "Enter your name.", values, picked };
  if (picked.length < Math.min(3, tags.length)) return { error: "Pick at least three interests.", values, picked };
  const { error } = await (await serverClient()).rpc("update_my_profile", { p: { ...values, ...(tags.length ? { interest_ids: picked } : {}) } }); // no tags read: leave the saved interests alone
  if (error) { console.error("saveProfile", error.message); return { error: "We could not save your profile just now. Please try again.", values, picked }; }
  revalidatePath("/account");
  return { notice: "Saved." };
}
