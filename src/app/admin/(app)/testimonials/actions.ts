"use server";
import { ACCESS } from "@/lib/admin/auth";
import { parseStoryForm } from "@/lib/admin/catalog-forms";
import { deleteEntity, saveEntity, setEntityState, type Entity, type EntityState } from "@/lib/admin/entity-actions";
import { missingMedia } from "@/lib/admin/media-query";
import { PROGRAM_STATUSES } from "@/lib/data/types";
import { serverClient } from "@/lib/supabase/server";

export type StoryState = EntityState;

// Student stories live in the `testimonials` table and at /admin/testimonials (the Final PRD's name for the module).
const cfg: Entity = { table: "testimonials", noun: "story", plural: "stories", base: "/admin/testimonials", access: ACCESS.stories, labelCol: "student_name" };

export async function saveStory(_prev: StoryState, fd: FormData): Promise<StoryState> {
  return saveEntity(cfg, fd, async (fd) => {
    const { value: v, errors } = parseStoryForm(fd);
    if (Object.keys(errors).length) return { errors };
    const bad = await missingMedia([v.photo]);
    if (bad) return { error: bad, errors: { photo: bad } };
    if (v.batchId) {
      const { data } = await (await serverClient()).from("batches").select("program_id").eq("id", v.batchId).maybeSingle();
      if (!data || data.program_id !== v.programId) return { errors: { batchId: "That batch does not belong to the chosen program." } };
    }
    const row = {
      student_name: v.studentName, photo_path: v.photo, quote: v.quote, video_url: v.videoUrl, achievement: v.achievement,
      program_id: v.programId, batch_id: v.batchId, is_featured: v.isFeatured, status: v.status,
    };
    return {
      rpc: "save_testimonial", payload: { row }, summary: `${v.studentName} (${v.status})`,
      checkErrors: { quote: "A published story needs a written quote or a video link." },
    };
  });
}

export async function setStoryStatus(fd: FormData) {
  // Publishing a story with no quote and no video is refused by the database (CHECK), so a quick Publish is guarded here with a clear message.
  return setEntityState(cfg, fd, { status: PROGRAM_STATUSES }, async (id, patch) => {
    if (patch.status !== "published") return;
    const { data } = await (await serverClient()).from("testimonials").select("quote, video_url").eq("id", id).maybeSingle();
    return data && (data.quote || data.video_url) ? undefined : "Add a written quote or a video link to the story before publishing it.";
  });
}

export async function deleteStory(fd: FormData) {
  return deleteEntity(cfg, fd);
}
