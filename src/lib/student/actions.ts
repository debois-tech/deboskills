"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { getTags } from "@/lib/data/public";
import { isUuid } from "@/lib/ids";
import { storedLessons } from "@/lib/lessons";
import { sendTicketEmail } from "@/lib/notify";
import { clampNote, NOTE_MAX, notesTableMissing, type NoteState } from "@/lib/student/notes";
import { serverClient } from "@/lib/supabase/server";

/** What a student can do. Each action re-checks the session; the database functions it calls check again and act only on that person. */
/** `values` and `picked` put a failed form back as it was (React resets forms after an action). */
export type ActionState = { error?: string; notice?: string; values?: Record<string, string>; picked?: string[] } | undefined;
const field = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function enrollFree(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole(ROLES);
  const id = field(fd, "id"), slug = field(fd, "slug");
  if (!isUuid(id) || !/^[a-z0-9-]+$/.test(slug)) return { error: "That program could not be found." };
  const { error } = await (await serverClient()).rpc("enroll_free", { p_program: id });
  if (error) {
    console.error("enrollFree", error.message);
    return { error: /closed/.test(error.message) ? "This program is not open for free enrollment." : "We could not enroll you just now. Please try again." };
  }
  revalidatePath("/account");
  redirect(`/learn/${slug}`);
}

export async function claimCertification(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole(ROLES);
  const id = field(fd, "id");
  if (!isUuid(id)) return { error: "That certification could not be found." };
  const { error } = await (await serverClient()).rpc("enroll_free_certification", { p_certification: id });
  if (error) {
    console.error("claimCertification", error.message);
    return { error: /closed/.test(error.message) ? "This certification is not available for free." : "We could not add it just now. Please try again." };
  }
  revalidatePath("/account");
  redirect("/account");
}

export async function attendEvent(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole(ROLES);
  const id = field(fd, "id");
  if (!isUuid(id)) return { error: "That event could not be found." };
  const { data, error } = await (await serverClient()).rpc("attend_event", { p_event: id });
  if (error) {
    console.error("attendEvent", error.message);
    const m = error.message;
    return { error: /full/.test(m) ? "All seats are taken." : /closed/.test(m) ? "Registration for this event is closed." : "We could not save your seat just now. Please try again." };
  }
  const t = data as { ticket_code: string; is_new: boolean; email: string; name: string; event_title: string; starts_at: string | null; venue: string };
  if (t.is_new) after(() => sendTicketEmail(t));
  revalidatePath("/account");
  redirect(`/account/tickets/${t.ticket_code}`);
}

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

/** Save the signed-in student's private note for one lesson. Scoped to their own user id AND to a program they are enrolled in (Row Level Security enforces both again). */
export async function saveNote(prev: NoteState, fd: FormData): Promise<NoteState> {
  const user = await requireRole(ROLES);
  const programId = field(fd, "program"), slug = field(fd, "slug"), lessonId = field(fd, "lesson");
  const fail = (error: string): NoteState => ({ body: prev.body, status: "error", error });
  if (!isUuid(programId) || !/^[a-z0-9-]+$/.test(slug) || !lessonId || lessonId.length > 200) return fail("That lesson could not be found.");
  const { body, tooLong } = clampNote(fd.get("body"));
  if (tooLong) return fail(`Notes can be at most ${NOTE_MAX.toLocaleString("en-IN")} characters.`);
  const sb = await serverClient();
  const [enrolled, content] = await Promise.all([
    sb.from("enrollments").select("id").eq("user_id", user.userId).eq("program_id", programId).maybeSingle(),
    sb.from("program_content").select("lessons").eq("program_id", programId).maybeSingle(),
  ]);
  const has = storedLessons(content.data?.lessons).some((l) => l.id === lessonId);
  if (!enrolled.data || !has) return fail("Notes are only for lessons in courses you are enrolled in.");
  const { error } = await sb.from("lesson_notes").upsert({ user_id: user.userId, program_id: programId, lesson_id: lessonId, body }, { onConflict: "user_id,program_id,lesson_id" });
  if (error) {
    if (notesTableMissing(error)) return fail("Notes aren't switched on yet.");
    console.error("saveNote", error.message);
    return fail("Couldn't save. Please try again.");
  }
  revalidatePath(`/learn/${slug}`);
  return { body, status: "saved" };
}
