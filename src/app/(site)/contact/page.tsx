import { LeadForm } from "@/components/LeadForm";
import { rhythm } from "@/components/rhythm";
import { PageHero, Section } from "@/components/ui";
import { CONTACT } from "@/content/pages";
import { SITE, whatsappHref } from "@/content/site";
import { getProgramOptions } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Contact", CONTACT.lead, "/contact");

export default async function ContactPage() {
  const programs = await getProgramOptions();
  const wa = whatsappHref(`Hi, I have a question about ${SITE.name}.`);
  const details: { label: string; text: string; href: string; external?: boolean }[] = [
    ...(SITE.email ? [{ label: "Email", text: SITE.email, href: `mailto:${SITE.email}` }] : []),
    ...(SITE.phone ? [{ label: "Phone", text: SITE.phone, href: SITE.phoneHref }] : []),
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
                        <a href={d.href} {...(d.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="mt-1 inline-block py-1 text-lg font-semibold underline-offset-4 hover:underline">
                          {d.text}{d.external && <span className="sr-only"> (opens in a new tab)</span>}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-4 max-w-sm text-lg text-muted">{CONTACT.noDetails}</p>}
              </div>
              <div className="max-w-3xl"><LeadForm programs={programs} initialIntent="enquiry" /></div>
            </div>
          </Section>
        ),
      }])}
    </>
  );
}
