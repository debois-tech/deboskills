/**
 * Lists shared by the admin screens, the sitemap and the form pipeline, kept in one neutral place so none of them can drift from the others.
 * Pure data: no server or admin imports.
 */

/** The fixed public pages whose search-engine text can be overridden. `key` is the admin URL segment. */
export const SEO_PATHS = [
  { key: "home", path: "/", label: "Home" },
  { key: "programs", path: "/programs", label: "Programs" },
  { key: "certifications", path: "/certifications", label: "Certifications" },
  { key: "internships", path: "/internships", label: "Internships" },
  { key: "events", path: "/events", label: "Workshops and events" },
  { key: "stories", path: "/stories", label: "Student stories" },
  { key: "projects", path: "/projects", label: "Student projects" },
  { key: "mentors", path: "/mentors", label: "Mentors" },
  { key: "about", path: "/about", label: "About" },
  { key: "faqs", path: "/faqs", label: "FAQs" },
  { key: "contact", path: "/contact", label: "Contact" },
  { key: "apply", path: "/apply", label: "Apply" },
  { key: "privacy-policy", path: "/privacy-policy", label: "Privacy Policy" },
  { key: "terms", path: "/terms", label: "Terms" },
] as const;
export const seoPathByKey = (key: string) => SEO_PATHS.find((p) => p.key === key);
/** Pages that still resolve but are no longer part of the site's UI, so the sitemap does not advertise them. */
const UNLISTED: readonly string[] = ["/internships", "/stories", "/projects"];
export const SITEMAP_PATHS: string[] = SEO_PATHS.map((p) => p.path).filter((p) => !UNLISTED.includes(p));

export const FORM_KEYS = [
  { key: "lead", label: "Enquiries and the contact form", note: "Used by the Contact page, program enquiries and certification enquiries." },
  { key: "application", label: "Learner applications", note: "Applying as a learner from Apply or a program page." },
  { key: "internship", label: "Internship applications", note: "The application form on each internship page." },
  { key: "event", label: "Event registrations", note: "The registration form on each event page." },
] as const;
export type FormKey = (typeof FORM_KEYS)[number]["key"];
