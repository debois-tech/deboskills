import "server-only";
import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import { SAMPLE, supabaseConfigured } from "./mode";

export type SitePage = { slug: string; title: string; lead: string; body: string; reviewed: boolean };

/** The editable text of About, Privacy Policy or Terms, or null while the team has not saved any (the typed default shows then). */
export const getPage = cache(async (slug: string): Promise<SitePage | null> => {
  if (SAMPLE || !supabaseConfigured()) return null;
  const { data, error } = await publicClient().from("pages").select("*").eq("slug", slug).maybeSingle();
  if (error) { console.error("getPage", error.message); return null; }
  return data ? { slug: data.slug, title: data.title ?? "", lead: data.lead ?? "", body: data.body ?? "", reviewed: data.reviewed === true } : null;
});
