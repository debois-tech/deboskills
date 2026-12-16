"use server";
import { ACCESS } from "@/lib/admin/auth";
import { parseMentorForm } from "@/lib/admin/catalog-forms";
import { deleteEntity, saveEntity, setEntityState, type Entity, type EntityState } from "@/lib/admin/entity-actions";
import { missingMedia } from "@/lib/admin/media-query";
import { PROGRAM_STATUSES } from "@/lib/data/types";

export type MentorState = EntityState;

const cfg: Entity = { table: "mentors", noun: "mentor", base: "/admin/mentors", access: ACCESS.mentors, labelCol: "name" };

export async function saveMentor(_prev: MentorState, fd: FormData): Promise<MentorState> {
  return saveEntity(cfg, fd, async (fd) => {
    const { value: v, errors } = parseMentorForm(fd);
    if (Object.keys(errors).length) return { errors };
    const bad = await missingMedia([v.photo]);
    if (bad) return { error: bad, errors: { photo: bad } };
    const row = {
      name: v.name, designation: v.designation, bio: v.bio, expertise: v.expertise, experience: v.experience, linkedin_url: v.linkedinUrl, github_url: v.githubUrl, website_url: v.websiteUrl,
      photo_path: v.photo, is_featured: v.isFeatured, status: v.status,
    };
    // The mentor and the programs they teach are saved by ONE database call, so a failure changes nothing.
    return { rpc: "save_mentor", payload: { row, programs: v.programIds }, summary: `${v.name} (${v.status})` };
  });
}

export async function setMentorStatus(fd: FormData) {
  return setEntityState(cfg, fd, { status: PROGRAM_STATUSES });
}

export async function deleteMentor(fd: FormData) {
  return deleteEntity(cfg, fd);
}
