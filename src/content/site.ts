/**
 * Site-wide facts. Contact details come from environment variables and are hidden while empty: nothing here is invented.
 * Copy that belongs to a single page lives next to that page's content module, never inside a component.
 */
const digits = (v: string | undefined) => (v ?? "").replace(/\D/g, "");

const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "";
const whatsapp = digits(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

export const SITE = {
  name: "DeboSkills",
  tagline: "Learn. Build. Become.",
  description: "Practical, project-based technology training programs from DeboisTech.",
  parent: { name: "DeboisTech", url: "https://www.deboistech.in", legalName: "DeboisTech IT Solutions LLP" },
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  phone,
  phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "",
  whatsappNumber: whatsapp,
  gaId: process.env.NEXT_PUBLIC_GA_ID ?? "",
} as const;

/** WhatsApp deep link with a prefilled message. Empty while no number is configured. */
export const whatsappHref = (message: string) =>
  SITE.whatsappNumber ? `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(message)}` : "";

/** Five labels plus one call to action keeps the glass pill on a single line from 1024px up. */
export const NAV = [
  { label: "Home", href: "/" },
  { label: "Programs", href: "/programs" },
  { label: "Internships", href: "/internships" },
  { label: "Certifications", href: "/certifications" },
  { label: "Events", href: "/events" },
  { label: "About", href: "/about" },
] as const;

export const APPLY_CTA = { label: "Apply now", href: "/apply" } as const;

export const INTENTS = [
  { value: "learner", label: "Apply as a learner" },
  { value: "enquiry", label: "Ask about a program" },
  { value: "institution", label: "Institution or team enquiry" },
] as const;
export type Intent = (typeof INTENTS)[number]["value"];
