/**
 * A link target for a menu, button or card: a site path ("/programs", never "//host", with no spaces or backslashes) or a full http(s) address.
 * Anything else (javascript:, mailto:, protocol-relative) is refused with null. One rule for every place a stored link reaches an anchor.
 */
export function siteHref(raw: string, max = 300): string | null {
  const h = raw.trim().slice(0, max);
  if (!h) return null;
  if (h.startsWith("/")) return /^\/(?!\/)[^\s\\]*$/.test(h) ? h : null;
  return httpUrl(h) || null;
}

/** Only http(s) addresses are accepted, so a stored or linked URL can never be a javascript: URL. "" stays "" (optional field); anything else invalid is null. */
export function httpUrl(raw: string): string | null {
  if (!raw) return "";
  try { const u = new URL(raw); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; }
}
