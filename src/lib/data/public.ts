import "server-only";
import { cache } from "react";
import { formatDate } from "@/lib/format";
import { publicClient } from "@/lib/supabase/public";
import { CERTIFICATION_SELECT, EVENT_SELECT, INTERNSHIP_SELECT, MENTOR_SELECT, PROGRAM_SELECT, PROJECT_SELECT, STORY_SELECT, rowToCertification, rowToEvent, rowToInternship, rowToMentor, rowToProgram, rowToProject, rowToStory } from "./map";
import { SAMPLE, supabaseConfigured } from "./mode";
import { SAMPLE_FAQS, SAMPLE_PROGRAMS, SAMPLE_TAGS } from "./sample";
import { batchIsOpen, internshipIsOpen, type Certification, type Internship, type Mentor, type SiteEvent, type Story, type StudentProject, type Faq, type Program, type ProgramOption, type Tag } from "./types";
import type { LessonType } from "@/lib/lessons";

/**
 * Public reads. Sample mode returns labelled fixtures (programs and FAQs only); with no Supabase config it returns nothing (pages show honest
 * empty states); otherwise it reads through the anonymous client, where Row Level Security only exposes published rows.
 * A database error is logged and treated as empty so one outage never breaks a whole page render.
 */
const live = () => !SAMPLE && supabaseConfigured();

/** The admin-curated topics, in the admin's order. */
export async function getTags(): Promise<Tag[]> {
  if (SAMPLE) return SAMPLE_TAGS;
  if (!live()) return [];
  const { data, error } = await publicClient().from("tags").select("id, slug, name").order("position").order("name");
  if (error) { console.error("getTags", error.message); return []; }
  return data ?? [];
}

export const getPublishedPrograms = cache(async (): Promise<Program[]> => {
  if (SAMPLE) return SAMPLE_PROGRAMS;
  if (!live()) return [];
  const { data, error } = await publicClient().from("programs").select(PROGRAM_SELECT).eq("status", "published").order("title");
  if (error) { console.error("getPublishedPrograms", error.message); return []; }
  return (data ?? []).map(rowToProgram);
});

/** The first few program titles for the footer: a narrow select instead of the full nested program rows. Same order as getPublishedPrograms (title). */
export const getFooterPrograms = cache(async (limit = 5): Promise<{ slug: string; title: string }[]> => {
  if (SAMPLE) return SAMPLE_PROGRAMS.slice(0, limit).map((p) => ({ slug: p.slug, title: p.title }));
  if (!live()) return [];
  const { data, error } = await publicClient().from("programs").select("slug, title").eq("status", "published").order("title").limit(limit);
  if (error) { console.error("getFooterPrograms", error.message); return []; }
  return data ?? [];
});

export const getPublishedProgram = cache(async (slug: string): Promise<Program | null> => {
  if (SAMPLE) return SAMPLE_PROGRAMS.find((p) => p.slug === slug) ?? null;
  if (!live()) return null;
  const { data, error } = await publicClient().from("programs").select(PROGRAM_SELECT).eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) { console.error("getPublishedProgram", error.message); return null; }
  return data ? rowToProgram(data) : null;
});

/** Lessons the admin marked "Free preview" on a published program. A booklet preview carries only its title: the text is never sent to visitors. GET, so it is cached with the page like the other reads. */
export async function getPreviewLessons(programId: string): Promise<{ id: string; title: string; type?: LessonType; video_url: string }[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().rpc("preview_lessons", { p_program: programId }, { get: true });
  if (error) {
    // PGRST202: the function is not in this database yet (migration not applied). The page simply has no preview block.
    if (error.code !== "PGRST202") console.error("getPreviewLessons", error.message);
    return [];
  }
  return Array.isArray(data) ? data : [];
}

/** Site-wide FAQs (not tied to a program or a certification). */
export async function getGlobalFaqs(): Promise<Faq[]> {
  if (SAMPLE) return SAMPLE_FAQS;
  if (!live()) return [];
  const { data, error } = await publicClient().from("faqs").select("*").is("program_id", null).is("certification_id", null).is("internship_id", null).is("event_id", null).eq("is_published", true).order("position");
  if (error) { console.error("getGlobalFaqs", error.message); return []; }
  return (data ?? []).map((f) => ({ id: f.id, question: f.question, answer: f.answer, programId: null, isPublished: true }));
}

/** Programs offered in the enquiry form's "interested program" list. */
export async function getProgramOptions(): Promise<ProgramOption[]> {
  return (await getPublishedPrograms()).map((p) => ({
    id: p.id, slug: p.slug, title: p.title,
    batches: p.batches.filter((b) => batchIsOpen(b)).map((b) => ({ id: b.id, label: [b.code || "Batch", b.startDate && `starts ${formatDate(b.startDate)}`].filter(Boolean).join(", ") })),
  }));
}

// ---------- certifications ----------

export async function getPublishedCertifications(): Promise<Certification[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().from("certifications").select(CERTIFICATION_SELECT).eq("status", "published").order("name");
  if (error) { console.error("getPublishedCertifications", error.message); return []; }
  return (data ?? []).map(rowToCertification);
}

export async function getPublishedCertification(slug: string): Promise<Certification | null> {
  if (!live()) return null;
  const { data, error } = await publicClient().from("certifications").select(CERTIFICATION_SELECT).eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) { console.error("getPublishedCertification", error.message); return null; }
  return data ? rowToCertification(data) : null;
}

/** Certifications offered in the enquiry form's "interested certification" list. */
export async function getCertificationOptions(): Promise<{ slug: string; name: string }[]> {
  return (await getPublishedCertifications()).map((c) => ({ slug: c.slug, name: c.name }));
}

// ---------- internships ----------

/** Published internships, those you can apply to right now first, then the rest by title. */
export async function getPublishedInternships(): Promise<Internship[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().from("internships").select(INTERNSHIP_SELECT).eq("status", "published").order("title");
  if (error) { console.error("getPublishedInternships", error.message); return []; }
  return (data ?? []).map(rowToInternship).sort((a, b) => Number(internshipIsOpen(b)) - Number(internshipIsOpen(a)) || a.title.localeCompare(b.title));
}

export async function getPublishedInternship(slug: string): Promise<Internship | null> {
  if (!live()) return null;
  const { data, error } = await publicClient().from("internships").select(INTERNSHIP_SELECT).eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) { console.error("getPublishedInternship", error.message); return null; }
  return data ? rowToInternship(data) : null;
}

// ---------- events ----------

/** Published events, soonest first (events without a date last). */
export async function getPublishedEvents(): Promise<SiteEvent[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().from("events").select(EVENT_SELECT).eq("status", "published").order("starts_at", { ascending: true, nullsFirst: false });
  if (error) { console.error("getPublishedEvents", error.message); return []; }
  return (data ?? []).map(rowToEvent);
}

export const getPublishedEvent = cache(async (slug: string): Promise<SiteEvent | null> => {
  if (!live()) return null;
  const { data, error } = await publicClient().from("events").select(EVENT_SELECT).eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) { console.error("getPublishedEvent", error.message); return null; }
  return data ? rowToEvent(data) : null;
});

// ---------- mentors, student stories, student projects ----------
// Featured first, then newest (stories, projects) or by name (mentors). Row Level Security hides drafts and archived rows from the anonymous client.

export async function getPublishedMentors(): Promise<Mentor[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().from("mentors").select(MENTOR_SELECT).eq("status", "published").order("name");
  if (error) { console.error("getPublishedMentors", error.message); return []; }
  return (data ?? []).map(rowToMentor).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
}

export async function getPublishedStories(): Promise<Story[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().from("testimonials").select(STORY_SELECT).eq("status", "published").order("created_at", { ascending: false });
  if (error) { console.error("getPublishedStories", error.message); return []; }
  return (data ?? []).map(rowToStory).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
}

export async function getPublishedProjects(): Promise<StudentProject[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().from("student_projects").select(PROJECT_SELECT).eq("status", "published").order("created_at", { ascending: false });
  if (error) { console.error("getPublishedProjects", error.message); return []; }
  return (data ?? []).map(rowToProject).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
}

/** The mentors and stories shown on a program page, picked from the same lists by the program's slug. */
export async function getProgramPeople(slug: string): Promise<{ mentors: Mentor[]; stories: Story[] }> {
  const [mentors, stories] = await Promise.all([getPublishedMentors(), getPublishedStories()]);
  return { mentors: mentors.filter((m) => m.programs.some((p) => p.slug === slug)), stories: stories.filter((s) => s.program?.slug === slug) };
}
