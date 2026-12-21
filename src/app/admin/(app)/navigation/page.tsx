import { AdminTitle, Notice } from "@/components/admin/ui";
import { NavigationForm, type NavRowDraft } from "@/components/admin/NavigationForm";
import { NAV } from "@/content/site";
import { ACCESS, requireRole } from "@/lib/admin/auth";
import { CTA_GROUP, FALLBACK_CTA, FALLBACK_FOOTER, type NavRow } from "@/lib/site-settings";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "Navigation" };

export default async function NavigationPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireRole(ACCESS.navigation);
  const { saved } = await searchParams;
  const { data } = await (await serverClient()).from("nav_items").select("area, group_label, label, href, position, is_enabled").order("position");
  const rows = (data ?? []) as NavRow[];
  const draft = (r: NavRow): NavRowDraft => ({ groupLabel: r.group_label, label: r.label, href: r.href, enabled: r.is_enabled });

  // An area with no saved rows shows the built-in default, so you edit what visitors see now.
  const headerRows = rows.filter((r) => r.area === "header");
  const header = headerRows.filter((r) => r.group_label !== CTA_GROUP).map(draft);
  const ctaRow = headerRows.find((r) => r.group_label === CTA_GROUP);
  const footerRows = rows.filter((r) => r.area === "footer");
  const footer = footerRows.length
    ? footerRows.map(draft)
    : [{ groupLabel: "Programs", label: "All programs", href: "/programs", enabled: true }, ...FALLBACK_FOOTER.flatMap((c) => c.links.map((l) => ({ groupLabel: c.heading, label: l.label, href: l.href, enabled: true })))];

  return (
    <>
      <AdminTitle title="Navigation" lead="The header menu and the footer links. The order here is the order on the website." />
      {saved && <Notice kind="ok">Saved. The {saved === "footer" ? "footer links are" : "header menu is"} live on the website.</Notice>}

      <section aria-labelledby="header-menu" className="rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5">
        <h2 id="header-menu" className="mb-1 text-lg font-bold">Header menu</h2>
        <p className="mb-5 max-w-2xl text-muted">Clear every row and save to go back to the built-in menu.</p>
        <NavigationForm key={`header-${saved ?? "x"}`} area="header"
          initial={header.length ? header : NAV.map((n) => ({ groupLabel: "", label: n.label, href: n.href, enabled: true }))}
          cta={ctaRow ? { label: ctaRow.label, href: ctaRow.href } : { label: FALLBACK_CTA.label, href: FALLBACK_CTA.href }} />
      </section>

      <section aria-labelledby="footer-links" className="mt-6 rounded-[var(--radius)] border border-line bg-wash/40 p-4 sm:p-5">
        <h2 id="footer-links" className="mb-1 text-lg font-bold">Footer links</h2>
        <p className="mb-5 max-w-2xl text-muted">Links with the same column heading share a column. Once you save, these replace the built-in columns, including the automatic list of programs. Clear every row and save to go back to the built-in footer.</p>
        <NavigationForm key={`footer-${saved ?? "x"}`} area="footer" initial={footer} />
      </section>
      <div className="h-20" />
    </>
  );
}
