/** Only http(s) addresses are accepted, so a stored or linked URL can never be a javascript: URL. "" stays "" (optional field); anything else invalid is null. */
export function httpUrl(raw: string): string | null {
  if (!raw) return "";
  try { const u = new URL(raw); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; }
}
