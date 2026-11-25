/** Object names in the public `media` bucket are `<uuid>.<ext>`. Anything else is rejected before it reaches the database. */
export const MEDIA_PATH = /^[0-9a-f-]{36}\.(png|jpg|webp)$/i;
export const MAX_MEDIA_BYTES = 2 * 1024 * 1024;

/** Every table column that stores a media path. A library file can be deleted only when none of these point at it. Add a row per stage. */
export const MEDIA_REFERENCES = [
  { table: "programs", column: "image_path", label: "a program" },
  { table: "programs", column: "banner_path", label: "a program" },
  { table: "programs", column: "social_image_path", label: "a program" },
  { table: "certifications", column: "badge_path", label: "a certification" },
  { table: "certifications", column: "banner_path", label: "a certification" },
  { table: "certification_providers", column: "logo_path", label: "a provider" },
  { table: "events", column: "banner_path", label: "an event" },
  { table: "mentors", column: "photo_path", label: "a mentor" },
  { table: "site_settings", column: "image_path", label: "the site logo" },
  { table: "homepage_sections", column: "image_path", label: "the live homepage" },
  { table: "homepage_drafts", column: "image_path", label: "the homepage draft" },
  { table: "seo_overrides", column: "og_image_path", label: "a page's sharing image" },
  { table: "testimonials", column: "photo_path", label: "a student story" },
  { table: "student_projects", column: "image_path", label: "a student project" },
] as const;

/** Public URL of a file in the media library, or "" when no path is set or Supabase is not configured. */
export function mediaUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base.replace(/\/$/, "")}/storage/v1/object/public/media/${path}` : "";
}

/** Detects the real image type from the first bytes, ignoring the client-supplied MIME type and file name. */
export function sniffImage(b: Uint8Array): { ext: "png" | "jpg" | "webp"; type: string } | null {
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", type: "image/png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}
