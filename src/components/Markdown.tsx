import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Safe Markdown (GFM) for lesson booklets and notes. Server component.
 * Safety: raw HTML is dropped (skipHtml, and no rehype-raw), links may only be http/https/mailto or relative,
 * images only relative or on the site's Supabase storage host (the only remote host the Content-Security-Policy img-src allows),
 * so javascript:/data: URLs and <script>/onerror never reach the page and no image is silently blocked by the browser.
 */
const ABSOLUTE = /^[a-z][a-z0-9+.-]*:/i;

/** The Supabase host that next.config.ts allows in img-src. Read per call so tests can set the env. */
function storageHost(): string {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host; } catch { return ""; }
}

/** Returns the URL when allowed, else null (the attribute is dropped). */
function safeUrl(url: string, key: string): string | null {
  const u = url.trim();
  if (!ABSOLUTE.test(u)) return u.startsWith("//") ? null : u; // relative path, #anchor or ?query; not protocol-relative
  const scheme = u.slice(0, u.indexOf(":")).toLowerCase();
  if (key === "src") {
    try { const host = storageHost(); return scheme === "https" && host && new URL(u).host === host ? u : null; } catch { return null; }
  }
  return scheme === "http" || scheme === "https" || scheme === "mailto" ? u : null;
}

const components: Components = {
  // ...rest keeps id, aria-label, aria-describedby and data-footnote-* that remark-gfm puts on footnote links.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- `node` must be removed from rest so it is not spread onto the DOM element
  a: ({ node: _node, href, children, ...rest }) => {
    const external = !!href && ABSOLUTE.test(href) && !href.startsWith("mailto:");
    return <a {...rest} href={href} rel="noopener noreferrer nofollow" {...(external ? { target: "_blank" } : {})}>{children}</a>;
  },
  // A blocked image (not on our storage host) shows its alt text instead of a broken box.
  // eslint-disable-next-line @next/next/no-img-element -- author-supplied storage URLs of unknown size
  img: ({ alt, src, title }) => src ? <img src={src} title={title} alt={alt ?? ""} loading="lazy" referrerPolicy="no-referrer" /> : alt ? <span>{alt}</span> : null,
  table: ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>,
};

// Descendant selectors keep the styling in one place; colours are the Bento tokens, so it flips with .light-surface.
const prose = [
  "max-w-none break-words text-ink [&>*:first-child]:mt-0",
  "[&_p]:my-4",
  "[&_h1]:mt-10 [&_h1]:mb-4 [&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:leading-tight",
  "[&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:leading-tight",
  "[&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-bold",
  "[&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:text-lg [&_h4]:font-bold [&_h5]:mt-5 [&_h5]:font-bold [&_h6]:mt-5 [&_h6]:font-semibold [&_h6]:text-muted",
  "[&_a]:font-semibold [&_a]:text-brand-text [&_a]:underline [&_a]:underline-offset-4",
  "[&_strong]:font-bold [&_em]:italic [&_del]:opacity-70",
  "[&_ul]:my-4 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:my-4 [&_ol]:ml-6 [&_ol]:list-decimal [&_li]:my-1 [&_li>ul]:my-1 [&_li>ol]:my-1",
  "[&_li:has(>input[type=checkbox])]:-ml-6 [&_li:has(>input[type=checkbox])]:list-none [&_input[type=checkbox]]:mr-2 [&_input[type=checkbox]]:accent-[var(--brand)]",
  "[&_blockquote]:my-5 [&_blockquote]:border-l-4 [&_blockquote]:border-brand [&_blockquote]:pl-4 [&_blockquote]:text-muted",
  "[&_hr]:my-8 [&_hr]:border-line",
  "[&_code]:rounded [&_code]:bg-wash [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em]",
  "[&_pre]:my-5 [&_pre]:overflow-x-auto [&_pre]:rounded-[var(--radius)] [&_pre]:border [&_pre]:border-line [&_pre]:bg-wash [&_pre]:p-4 [&_pre]:text-sm [&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "[&_img]:my-5 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-[var(--radius)]",
  "[&_table]:my-5 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[15px]",
  "[&_th]:border [&_th]:border-line [&_th]:bg-wash [&_th]:px-3 [&_th]:py-2 [&_th]:font-semibold [&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-2",
].join(" ");

export function Markdown({ source }: { source: string }) {
  return (
    <div className={prose}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml urlTransform={safeUrl} components={components}>{source}</ReactMarkdown>
    </div>
  );
}
