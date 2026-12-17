import Link from "next/link";
import { AdminTitle } from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";

export const metadata = { title: "Site content" };

const LINKS = [
  ["/admin/homepage", "Homepage", "Headline, sections and their order"],
  ["/admin/pages", "Pages", "About, privacy policy and terms. Contact details are in Settings"],
  ["/admin/navigation", "Navigation", "Links in the header and footer"],
  ["/admin/faqs", "FAQs", "Questions shown across the site"],
  ["/admin/media", "Media", "Images for covers, posters and photos"],
  ["/admin/batches", "Batches", "Dates and seats of offline programs"],
  ["/admin/categories", "Categories", "Groups for programs"],
  ["/admin/certification-providers", "Certification providers", "Who issues each certification"],
  ["/admin/event-registrations", "Event registrations", "Who is coming to which event"],
  ["/admin/applications", "Applications", "Applications sent from the apply form"],
  ["/admin/certification-enquiries", "Certification enquiries", "Questions about certifications"],
  ["/admin/internships", "Internships", "Not in the site menu, but the pages still work"],
  ["/admin/internship-applications", "Internship applications", "Applications and resumes"],
  ["/admin/testimonials", "Student stories", "Not in the site menu"],
  ["/admin/projects", "Student projects", "Not in the site menu"],
  ["/admin/forms", "Forms", "Who gets emailed about submissions"],
  ["/admin/seo", "SEO", "Search titles and descriptions"],
  ["/admin/settings", "Settings", "Contact details, social links, logo"],
  ["/admin/integrations", "Integrations", "Analytics"],
  ["/admin/users", "Users", "Accounts, roles, deactivation"],
  ["/admin/activity-logs", "Activity log", "Who changed what"],
];

export default async function SiteContentPage() {
  await requireRole(ADMIN);
  return (
    <>
      <AdminTitle title="Site content" lead="Everything about the website that is not a program, event, certification or mentor." />
      <ul className="grid max-w-6xl gap-3 pb-10 sm:grid-cols-2 xl:grid-cols-3">
        {LINKS.map(([href, label, hint]) => (
          <li key={href} className="flex">
            <Link href={href} className="flex flex-1 flex-col justify-center rounded-[var(--radius-lg)] border border-line bg-wash p-5 transition-colors hover:border-brand-text">
              <span className="text-lg font-bold">{label}</span><span className="mt-1 text-sm text-muted">{hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
