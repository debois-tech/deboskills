import Link from "next/link";
import { SITE } from "@/content/site";
import { getPublishedPrograms } from "@/lib/data/public";

const linkClass = "inline-block py-2 text-[15px] text-muted transition-colors hover:text-ink";
const heading = "mb-2 text-base font-bold text-ink";

/** Closing footer. A white surface that ends the black/white rhythm; the last section above it is white too, so no edge sits between them. */
export async function SiteFooter() {
  const programs = (await getPublishedPrograms()).slice(0, 5);
  return (
    <footer className="light-surface border-t border-line">
      <div className="container-x pt-14 sm:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          <nav aria-label="Programs">
            <p className={heading}>Programs</p>
            <ul>
              <li><Link href="/programs" className={linkClass}>All programs</Link></li>
              {programs.map((p) => <li key={p.slug}><Link href={`/programs/${p.slug}`} className={linkClass}>{p.title}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="DeboSkills">
            <p className={heading}>DeboSkills</p>
            <ul>
              <li><Link href="/certifications" className={linkClass}>Certifications</Link></li>
              <li><Link href="/internships" className={linkClass}>Internships</Link></li>
              <li><Link href="/events" className={linkClass}>Workshops and events</Link></li>
              <li><Link href="/stories" className={linkClass}>Student stories</Link></li>
              <li><Link href="/projects" className={linkClass}>Student projects</Link></li>
              <li><Link href="/mentors" className={linkClass}>Mentors</Link></li>
              <li><Link href="/apply" className={linkClass}>Apply</Link></li>
              <li><Link href="/about" className={linkClass}>About</Link></li>
              <li><Link href="/faqs" className={linkClass}>FAQs</Link></li>
              <li><Link href="/contact" className={linkClass}>Contact</Link></li>
            </ul>
          </nav>
          <nav aria-label="Legal">
            <p className={heading}>Legal</p>
            <ul>
              <li><Link href="/privacy-policy" className={linkClass}>Privacy</Link></li>
              <li><Link href="/terms" className={linkClass}>Terms</Link></li>
            </ul>
          </nav>
          <div>
            <p className={heading}>Part of DeboisTech</p>
            <address className="not-italic">
              <ul>
                <li><a href={SITE.parent.url} target="_blank" rel="noopener noreferrer" className={linkClass}>deboistech.in<span className="sr-only"> (opens in a new tab)</span></a></li>
                {SITE.email && <li><a href={`mailto:${SITE.email}`} className={linkClass}>{SITE.email}</a></li>}
                {SITE.phone && <li><a href={SITE.phoneHref} className={linkClass}>{SITE.phone}</a></li>}
              </ul>
            </address>
          </div>
        </div>
        {/* Decorative watermark drawn with a pseudo-element: it is not text, so it is not read aloud and is not a contrast target. */}
        <div aria-hidden className="display mt-14 select-none text-[clamp(3rem,13vw,11rem)] text-ink/[0.07] before:content-['Learn._Build._Become.'] sm:mt-20" />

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
