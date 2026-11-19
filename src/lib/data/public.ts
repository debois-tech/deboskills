import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { PROGRAM_SELECT, rowToProgram } from "./map";
import { SAMPLE, supabaseConfigured } from "./mode";
import { SAMPLE_FAQS, SAMPLE_PROGRAMS } from "./sample";
import type { Faq, Program, ProgramOption } from "./types";

/**
 * Public reads. Sample mode returns labelled fixtures; with no Supabase config it returns nothing (pages show honest empty states);
 * otherwise it reads through the anonymous client, where Row Level Security only exposes published rows.
 * A database error is logged and treated as empty so one outage never breaks a whole page render.
 */
const live = () => !SAMPLE && supabaseConfigured();

export async function getPublishedPrograms(): Promise<Program[]> {
  if (SAMPLE) return SAMPLE_PROGRAMS;
  if (!live()) return [];
  const { data, error } = await publicClient().from("programs").select(PROGRAM_SELECT).eq("status", "published").order("title");
  if (error) { console.error("getPublishedPrograms", error.message); return []; }
  return (data ?? []).map(rowToProgram);
}

export async function getPublishedProgram(slug: string): Promise<Program | null> {
  if (SAMPLE) return SAMPLE_PROGRAMS.find((p) => p.slug === slug) ?? null;
  if (!live()) return null;
  const { data, error } = await publicClient().from("programs").select(PROGRAM_SELECT).eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) { console.error("getPublishedProgram", error.message); return null; }
  return data ? rowToProgram(data) : null;
}

/** Site-wide FAQs (not tied to a program). */
export async function getGlobalFaqs(): Promise<Faq[]> {
  if (SAMPLE) return SAMPLE_FAQS;
  if (!live()) return [];
  const { data, error } = await publicClient().from("faqs").select("*").is("program_id", null).eq("is_published", true).order("position");
  if (error) { console.error("getGlobalFaqs", error.message); return []; }
  return (data ?? []).map((f) => ({ id: f.id, question: f.question, answer: f.answer, programId: null, isPublished: true }));
}

/** Programs offered in the enquiry form's "interested program" list. */
export async function getProgramOptions(): Promise<ProgramOption[]> {
  return (await getPublishedPrograms()).map((p) => ({ id: p.id, slug: p.slug, title: p.title }));
}
