import Link from "next/link";
import { SITE } from "@/content/site";
import { getPublishedPrograms } from "@/lib/data/public";
import { FALLBACK_FOOTER, getFooterColumns, getSiteSettings, type FooterColumn, type NavLink } from "@/lib/data/site";

const linkClass = "inline-block py-2 text-[15px] text-muted transition-colors hover:text-ink";
const heading = "mb-2 text-base font-bold text-ink";

const FooterLink = ({ l }: { l: NavLink }) => l.external
  ? <a href={l.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{l.label}<span className="sr-only"> (opens in a new tab)</span></a>
  : <Link href={l.href} className={linkClass}>{l.label}</Link>;

/**
 * Closing footer. A white surface that ends the black/white rhythm; the last section above it is white too, so no edge sits between them.
 * The link columns come from Navigation in the admin; until the footer has rows it shows the typed columns, with the first published programs.
 */
export async function SiteFooter() {
  const [settings, saved] = await Promise.all([getSiteSettings(), getFooterColumns()]);
  let columns: FooterColumn[] | null = saved;
  if (!columns) {
    const programs = (await getPublishedPrograms()).slice(0, 5);
    columns = [{ heading: "Programs", links: [{ label: "All programs", href: "/programs", external: false }, ...programs.map((p) => ({ label: p.title, href: `/programs/${p.slug}`, external: false }))] }, ...FALLBACK_FOOTER];
  }
  return (
    <footer className="light-surface border-t border-line">
      <div className="container-x pt-14 sm:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {columns.map((c) => (
            <nav key={c.heading} aria-label={c.heading}>
              <h2 className={heading}>{c.heading}</h2>
              <ul>{c.links.map((l) => <li key={l.href + l.label}><FooterLink l={l} /></li>)}</ul>
            </nav>
          ))}
          <div>
            <h2 className={heading}>Part of DeboisTech</h2>
            <address className="not-italic">
              <ul>
                <li><a href={SITE.parent.url} target="_blank" rel="noopener noreferrer" className={linkClass}>deboistech.in<span className="sr-only"> (opens in a new tab)</span></a></li>
                {settings.email && <li><a href={`mailto:${settings.email}`} className={linkClass}>{settings.email}</a></li>}
                {settings.phone && <li><a href={settings.phoneHref} className={linkClass}>{settings.phone}</a></li>}
                {settings.address && <li className="whitespace-pre-line py-2 text-[15px] text-muted">{settings.address}</li>}
              </ul>
            </address>
            {settings.social.length > 0 && (
              <nav aria-label="Social media" className="mt-4">
                <ul>{settings.social.map((s) => <li key={s.url}><FooterLink l={{ label: s.label, href: s.url, external: true }} /></li>)}</ul>
              </nav>
            )}
          </div>
        </div>
        {/* Decorative watermark drawn with a pseudo-element: it is not text, so it is not read aloud and is not a contrast target. The text is the tagline from Settings. */}
        <div aria-hidden style={{ ["--wm" as string]: JSON.stringify(settings.tagline.replace(/[^\P{C}]/gu, "")) }} className="display mt-14 select-none text-[clamp(3rem,13vw,11rem)] text-ink/[0.07] before:content-[var(--wm)] sm:mt-20" />

      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-1 py-5 pb-[max(5rem,env(safe-area-inset-bottom))] text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:pb-5">
          <p>© {new Date().getFullYear()} {SITE.parent.legalName}. All rights reserved.</p>
          <p>{SITE.name} is a {SITE.parent.name} initiative.</p>
        </div>
      </div>
    </footer>
  );
}
