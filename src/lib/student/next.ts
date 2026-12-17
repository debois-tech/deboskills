export const AFTER_AUTH = "after_auth";

/** A path on this site to return to after logging in, or null. Anything that could leave the site (//host, /\\host, https://, and /.//host, which collapses to //host) is refused. */
export const safeNext = (v: unknown): string | null => (typeof v === "string" && v.length < 300 && !v.includes("//") && /^\/(?![/\\])[\w\-.~/?=&%]*$/.test(v) ? v : null);
