/** The embeddable address of a YouTube link (watch, youtu.be, shorts, live or embed), on the no-cookie domain. Null for anything else. */
export function youtubeEmbed(raw: string): string | null {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  const host = u.hostname.replace(/^(www|m)\./, "");
  let id: string | null | undefined = null;
  if (host === "youtu.be") id = u.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") id = u.pathname === "/watch" ? u.searchParams.get("v") : /^\/(?:embed|shorts|live)\/([^/]+)/.exec(u.pathname)?.[1];
  return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
}

/** What is wrong with a lesson's video link, in the admin's words. Null when it plays or is empty (the video can be added later). */
export function videoLinkProblem(raw: string): string | null {
  const v = raw.trim();
  if (!v || youtubeEmbed(v)) return null;
  if (/(drive|docs)\.google\.com/i.test(v)) return "Google Drive videos cannot play here. Upload the video to YouTube as Unlisted and paste that link.";
  if (/vimeo\.com/i.test(v)) return "Vimeo videos cannot play here. Upload the video to YouTube as Unlisted and paste that link.";
  if (/youtu\.?be/i.test(v)) return "This YouTube link looks incomplete or mistyped. Copy it again from YouTube's Share button, like https://youtu.be/dQw4w9WgXcQ";
  return "This is not a YouTube video link. Paste a link like https://youtu.be/dQw4w9WgXcQ";
}
