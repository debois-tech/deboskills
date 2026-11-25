import { checked, readRows, text, type ProgramErrors } from "@/lib/admin/program-form";
import { APPLY_CTA, NAV, SITE } from "@/content/site";
import { httpUrl, siteHref } from "@/lib/url";

/**
 * Site settings and navigation: pure parsing, validation and fallbacks (no Next, no Supabase), so it is unit tested.
 * The database holds what the admin typed; anything empty or invalid falls back to the environment/typed value in SITE, so the site renders
 * even when the tables are empty. A stored value is never trusted: it is re-validated every time it is read.
 */

export type SocialLink = { label: string; url: string };
export type SiteSettings = {
  email: string; phone: string; phoneHref: string; address: string; social: SocialLink[];
  logoPath: string; tagline: string;
  gaId: string; whatsappNumber: string; whatsappMessage: string; whatsappEnabled: boolean;
};
export type StoredRow = { key: string; value: unknown; image_path?: string | null };

export const DEFAULT_WA_MESSAGE = `Hi, I'd like to know more about the programs at ${SITE.name}.`;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const PHONE = /^[+\d][\d\s\-()]{6,19}$/;
const GA_ID = /^[A-Za-z0-9-]{3,30}$/;

export const digitsOnly = (v: string) => v.replace(/\D/g, "").slice(0, 15);
export const phoneHref = (phone: string) => (phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "");
/** A wa.me link, or "" while there is no number. */
export const waLink = (number: string, message: string) => (number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : "");

/** A menu or footer link target: a site path ("/programs", never "//host" or with a backslash) or a full http(s) address. null = refuse. */
export const cleanHref = (raw: string): string | null => siteHref(raw);

/** Social links as stored: at most 12, each with a name and an http(s) address. Anything else is dropped. */
export function cleanSocial(items: unknown): SocialLink[] {
  if (!Array.isArray(items)) return [];
  const out: SocialLink[] = [];
  for (const it of items) {
    if (out.length === 12) break;
    const o = obj(it), label = str(o.label, 40), url = httpUrl(str(o.url, 300));
    if (label && url) out.push({ label, url });
  }
  return out;
}

/** What the database holds, validated, with empty strings where nothing (valid) is stored. Used by the admin forms. */
export function readStored(rows: StoredRow[]): SiteSettings {
  const by = new Map(rows.map((r) => [r.key, r]));
  const c = obj(by.get("contact")?.value), i = obj(by.get("integrations")?.value), b = by.get("branding");
  const email = str(c.email, 254), phone = str(c.phone, 30), ga = str(i.gaId, 30);
  return {
    email: EMAIL.test(email) ? email : "", phone: PHONE.test(phone) ? phone : "", phoneHref: "", address: str(c.address, 300),
    social: cleanSocial(obj(by.get("social")?.value).items),
    logoPath: str(b?.image_path, 80), tagline: str(obj(b?.value).tagline, 100),
    gaId: GA_ID.test(ga) ? ga : "", whatsappNumber: digitsOnly(str(i.whatsappNumber, 30)), whatsappMessage: str(i.whatsappMessage, 300), whatsappEnabled: i.whatsappEnabled !== false,
  };
}

/** What the public site uses: the stored values, with the environment/typed value filling every blank. */
export function resolveSettings(rows: StoredRow[]): SiteSettings {
  const s = readStored(rows);
  const phone = s.phone || SITE.phone;
  return {
    ...s, email: s.email || SITE.email, phone, phoneHref: phoneHref(phone), tagline: s.tagline || SITE.tagline,
    gaId: s.gaId || SITE.gaId, whatsappNumber: s.whatsappNumber || SITE.whatsappNumber, whatsappMessage: s.whatsappMessage || DEFAULT_WA_MESSAGE,
  };
}

// ---------- navigation ----------

export type NavLink = { label: string; href: string; external: boolean };
export type NavRow = { area: string; group_label: string; label: string; href: string; position: number; is_enabled: boolean };
export type FooterColumn = { heading: string; links: NavLink[] };

/** A header row whose group_label is this reserved word is the primary call-to-action button, not a menu item. */
export const CTA_GROUP = "cta";

const link = (label: string, href: string): NavLink => ({ label, href, external: /^https?:/i.test(href) });
const usable = (rows: NavRow[], area: string) =>
  rows.filter((r) => r.area === area && r.is_enabled && r.label.trim() && cleanHref(r.href)).sort((a, b) => a.position - b.position);

export const FALLBACK_CTA: NavLink = link(APPLY_CTA.label, APPLY_CTA.href);

/** The header menu and the call-to-action. No usable menu rows means the typed default menu. */
export function resolveHeaderNav(rows: NavRow[]): { items: NavLink[]; cta: NavLink } {
  const h = usable(rows, "header");
  const items = h.filter((r) => r.group_label !== CTA_GROUP).map((r) => link(r.label.trim(), cleanHref(r.href)!));
  const cta = h.filter((r) => r.group_label === CTA_GROUP).map((r) => link(r.label.trim(), cleanHref(r.href)!)).at(-1) ?? FALLBACK_CTA;
  return { items: items.length ? items : NAV.map((n) => link(n.label, n.href)), cta };
}

/** The typed footer columns used while the footer has no rows. The Programs column is built from the published programs by SiteFooter. */
export const FALLBACK_FOOTER: FooterColumn[] = [
  { heading: "DeboSkills", links: [
    ["Certifications", "/certifications"], ["Internships", "/internships"], ["Workshops and events", "/events"], ["Student stories", "/stories"], ["Student projects", "/projects"],
    ["Mentors", "/mentors"], ["Apply", "/apply"], ["About", "/about"], ["FAQs", "/faqs"], ["Contact", "/contact"],
  ].map(([l, h]) => link(l, h)) },
  { heading: "Legal", links: [link("Privacy", "/privacy-policy"), link("Terms", "/terms")] },
];

/** Footer columns in the order their headings first appear. null = no usable rows (use the typed footer). */
export function resolveFooter(rows: NavRow[]): FooterColumn[] | null {
  const cols = new Map<string, NavLink[]>();
  for (const r of usable(rows, "footer")) {
    const heading = r.group_label.trim().slice(0, 60) || "Links";
    cols.set(heading, [...(cols.get(heading) ?? []), link(r.label.trim(), cleanHref(r.href)!)]);
  }
  return cols.size ? [...cols].map(([heading, links]) => ({ heading, links })) : null;
}

// ---------- admin form parsing ----------

const FIX = "Fix the highlighted fields and save again.";
export { FIX as FORM_FIX };

export type SettingsInput = { email: string; phone: string; address: string; tagline: string; logo: string; social: SocialLink[] };
export function parseSettingsForm(fd: FormData): { value: SettingsInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const email = text(fd, "email", 254), phone = text(fd, "phone", 30);
  if (email && !EMAIL.test(email)) errors.email = "Enter a valid email address, like name@example.com.";
  if (phone && !PHONE.test(phone)) errors.phone = "Enter a phone number using digits, spaces, + and dashes.";
  const rows = readRows(fd, "social").map((r) => ({ label: (r.label ?? "").trim().slice(0, 40), url: (r.url ?? "").trim().slice(0, 300) })).filter((r) => r.label || r.url);
  const social: SocialLink[] = [];
  for (const r of rows) { const url = httpUrl(r.url); if (r.label && url) social.push({ label: r.label, url }); else errors.social = "Every link needs a name and a full web address starting with https://."; }
  if (social.length > 12) errors.social = "Add at most 12 social links.";
  return { errors, value: { email, phone, address: text(fd, "address", 300), tagline: text(fd, "tagline", 100), logo: text(fd, "logo", 80), social } };
}

export type IntegrationsInput = { gaId: string; whatsappNumber: string; whatsappMessage: string; whatsappEnabled: boolean };
export function parseIntegrationsForm(fd: FormData): { value: IntegrationsInput; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const gaId = text(fd, "gaId", 30), numberRaw = text(fd, "whatsappNumber", 30);
  if (gaId && !GA_ID.test(gaId)) errors.gaId = "Use the measurement ID from Google Analytics, like G-XXXXXXXXXX.";
  const whatsappNumber = digitsOnly(numberRaw);
  if (numberRaw && (whatsappNumber.length < 8 || whatsappNumber.length > 15)) errors.whatsappNumber = "Enter the number with its country code, 8 to 15 digits, like 919876543210.";
  return { errors, value: { gaId, whatsappNumber, whatsappMessage: text(fd, "whatsappMessage", 300), whatsappEnabled: checked(fd, "whatsappEnabled") } };
}

export type NavItemInput = { group_label: string; label: string; href: string; is_enabled: boolean };
/**
 * One menu area from the form. Rows are named items[n][groupLabel|label|href|enabled]; errors are keyed `items.n.field` (n = the row's place in the
 * form, blank rows included, so the message lands on the right row). The header's call-to-action (ctaLabel, ctaHref) becomes a last row with the
 * reserved group_label "cta".
 */
export function parseNavForm(fd: FormData, area: "header" | "footer"): { items: NavItemInput[]; errors: ProgramErrors } {
  const errors: ProgramErrors = {};
  const items: NavItemInput[] = [];
  readRows(fd, "items").forEach((r, n) => {
    const groupLabel = (r.groupLabel ?? "").trim().slice(0, 60), label = (r.label ?? "").trim().slice(0, 60), href = (r.href ?? "").trim();
    if (!groupLabel && !label && !href) return;
    if (!label) errors[`items.${n}.label`] = "Enter the link text.";
    const clean = cleanHref(href);
    if (!clean) errors[`items.${n}.href`] = "Enter a site path starting with / or a full web address starting with https://.";
    if (area === "footer" && !groupLabel) errors[`items.${n}.groupLabel`] = "Enter the column heading.";
    items.push({ group_label: area === "footer" ? groupLabel : "", label, href: clean ?? href, is_enabled: r.enabled === "on" });
  });
  if (items.length > (area === "header" ? 10 : 60)) errors.items = area === "header" ? "Use at most 10 menu items." : "Use at most 60 footer links.";
  if (area === "header") {
    const label = text(fd, "ctaLabel", 40), href = text(fd, "ctaHref", 300);
    if (label || href) {
      const clean = cleanHref(href);
      if (!label) errors.ctaLabel = "Enter the button text, or clear the destination.";
      if (!clean) errors.ctaHref = "Enter a site path starting with / or a full web address starting with https://.";
      if (label && clean) items.push({ group_label: CTA_GROUP, label, href: clean, is_enabled: true });
    }
  }
  return { items, errors };
}
