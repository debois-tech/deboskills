import { LeadForm } from "@/components/LeadForm";
import { rhythm } from "@/components/rhythm";
import { PageHero, Section } from "@/components/ui";
import { CONTACT } from "@/content/pages";
import { SITE } from "@/content/site";
import { getSiteSettings, waLink } from "@/lib/data/site";
import { getProgramOptions } from "@/lib/data/public";
import { seoMeta } from "@/lib/seo";

export function generateMetadata() { return seoMeta("Contact", CONTACT.lead, "/contact"); }

export default async function ContactPage() {
  // Contact details come from Settings and Integrations in the admin, with the environment values as the fallback.
  const [programs, site] = await Promise.all([getProgramOptions(), getSiteSettings()]);
  const wa = site.whatsappEnabled ? waLink(site.whatsappNumber, `Hi, I have a question about ${SITE.name}.`) : "";
  const details: { label: string; text: string; href: string; external?: boolean }[] = [
    ...(site.email ? [{ label: "Email", text: site.email, href: `mailto:${site.email}` }] : []),
    ...(site.phone ? [{ label: "Phone", text: site.phone, href: site.phoneHref }] : []),
    ...(site.address ? [{ label: "Address", text: site.address, href: "" }] : []),
    ...(wa ? [{ label: "WhatsApp", text: "Message us", href: wa, external: true }] : []),
  ];
  return (
    <>
      <PageHero title={CONTACT.title} lead={CONTACT.lead} />
      {rhythm([{
        key: "contact",
        render: (theme) => (
          <Section key="contact" theme={theme} labelledBy="contact-title">
            <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
              <div>
                <h2 id="contact-title" className="display text-3xl sm:text-4xl">Talk to the team.</h2>
                {details.length ? (
                  <ul className="mt-6">
                    {details.map((d) => (
                      <li key={d.label} className="border-t border-line py-4">
                        <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-muted">{d.label}</p>
                        {d.href ? (
                          <a href={d.href} {...(d.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="mt-1 inline-block py-1 text-lg font-semibold underline-offset-4 hover:underline">
                            {d.text}{d.external && <span className="sr-only"> (opens in a new tab)</span>}
                          </a>
                        ) : <p className="mt-1 whitespace-pre-line py-1 text-lg font-semibold">{d.text}</p>}
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-4 max-w-sm text-lg text-muted">{CONTACT.noDetails}</p>}
              </div>
              <div className="max-w-3xl"><LeadForm programs={programs} initialIntent="enquiry" contactEmail={site.email} /></div>
            </div>
          </Section>
        ),
      }])}
    </>
  );
}
