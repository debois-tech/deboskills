import "server-only";
import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import { resolveFooter, resolveHeaderNav, resolveSettings, type FooterColumn, type NavLink, type NavRow, type SiteSettings } from "@/lib/site-settings";
import { SAMPLE, supabaseConfigured } from "./mode";

export { FALLBACK_CTA, FALLBACK_FOOTER, waLink } from "@/lib/site-settings";
export type { FooterColumn, NavLink, SiteSettings };

/**
 * Site settings and menus for the public pages. Read through the anonymous client (Row Level Security lets everyone read these tables, which
 * is why they never hold a secret). With no database, or on any error, the typed/environment fallback is used, so the site always renders.
 * `cache` makes each lookup run once per request, however many components ask.
 */
const live = () => !SAMPLE && supabaseConfigured();

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!live()) return resolveSettings([]);
  const { data, error } = await publicClient().from("site_settings").select("key, value, image_path");
  if (error) { console.error("getSiteSettings", error.message); return resolveSettings([]); }
  return resolveSettings(data ?? []);
});

const navRows = cache(async (): Promise<NavRow[]> => {
  if (!live()) return [];
  const { data, error } = await publicClient().from("nav_items").select("area, group_label, label, href, position, is_enabled").order("position");
  if (error) { console.error("getNavItems", error.message); return []; }
  return (data ?? []) as NavRow[];
});

/** Header menu items plus the primary call-to-action button (a header row whose group_label is "cta"). */
export const getHeaderNav = cache(async () => resolveHeaderNav(await navRows()));

/** Footer columns from the database, or null when the footer has no rows (the footer then builds its typed columns). */
export const getFooterColumns = cache(async (): Promise<FooterColumn[] | null> => resolveFooter(await navRows()));
