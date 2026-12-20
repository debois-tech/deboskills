import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { serverClient } from "@/lib/supabase/server";
import { resolveHomepage, type HomeSection, type StoredSection } from "@/lib/home-sections";
import { SAMPLE, supabaseConfigured } from "./mode";
import { getGlobalFaqs, getPublishedCertifications, getPublishedEvents, getPublishedInternships, getPublishedMentors, getPublishedPrograms, getPublishedProjects, getPublishedStories } from "./public";
import type { Certification, Internship, Mentor, Program, SiteEvent, Story, StudentProject } from "./types";

/** Homepage reads. The live homepage is read as an anonymous visitor; the draft is read as the signed-in admin (visitors can never read it). */
const live = () => !SAMPLE && supabaseConfigured();

const toStored = (rows: unknown): StoredSection[] => (Array.isArray(rows) ? (rows as StoredSection[]) : []);

async function liveRows(): Promise<StoredSection[]> {
  if (!live()) return [];
  const { data, error } = await publicClient().from("homepage_sections").select("key, position, is_enabled, content, image_path");
  if (error) { console.error("getLiveHomepage", error.message); return []; }
  return toStored(data);
}

/** The published homepage, every section merged over the typed defaults. With nothing stored (or on an error) it is the default homepage. */
export async function getLiveHomepage(): Promise<HomeSection[]> {
  return resolveHomepage(await liveRows());
}

/** For the admin: the draft if one exists, else what is live, else the defaults. `hasDraft` says whether a draft row set exists. */
export async function getHomepageState(): Promise<{ draft: HomeSection[]; live: HomeSection[]; hasDraft: boolean }> {
  const liveSections = resolveHomepage(await liveRows());
  const { data, error } = await (await serverClient()).from("homepage_drafts").select("key, position, is_enabled, content, image_path");
  if (error) console.error("getHomepageState", error.message);
  const rows = error ? [] : toStored(data);
  return { draft: rows.length ? resolveHomepage(rows) : liveSections, live: liveSections, hasDraft: rows.length > 0 };
}

/** What the homepage actually renders, fetched once per render. Each list is already limited to published rows by Row Level Security. */
export type HomeBundle = {
  programs: Program[]; certifications: Certification[]; mentors: Mentor[]; events: SiteEvent[]; faqs: { id?: string; question: string; answer: string }[];
};

export async function getHomeBundle(): Promise<HomeBundle> {
  const [programs, certifications, mentors, events, faqs] = await Promise.all([
    getPublishedPrograms(), getPublishedCertifications(), getPublishedMentors(), getPublishedEvents(), getGlobalFaqs(),
  ]);
  return { programs, certifications, mentors, events, faqs: faqs.map((f) => ({ id: f.id, question: f.question, answer: f.answer })) };
}

/** Admin only: everything a section's item picker can offer, including the lists the homepage itself does not render. */
export type HomePickerBundle = HomeBundle & { internships: Internship[]; projects: StudentProject[]; stories: Story[] };

export async function getHomePickerBundle(): Promise<HomePickerBundle> {
  const [base, internships, projects, stories] = await Promise.all([getHomeBundle(), getPublishedInternships(), getPublishedProjects(), getPublishedStories()]);
  return { ...base, internships, projects, stories };
}
