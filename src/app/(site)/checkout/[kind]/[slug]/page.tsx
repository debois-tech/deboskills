import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PayPanel } from "@/components/bento/PayPanel";
import { Cover } from "@/components/bento/Tiles";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { getPublishedCertification, getPublishedEvent, getPublishedProgram } from "@/lib/data/public";
import { paidPrice, programPrice } from "@/lib/student/items";
import { priceOf } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function load(kind: string, slug: string) {
  if (kind === "programs") {
    const p = await getPublishedProgram(slug);
    return p && { id: p.id, table: "enrollments", column: "program_id", owned: `/learn/${slug}`, title: p.title, image: p.imagePath || p.bannerPath, price: programPrice(p), payable: p.isPaid && priceOf(p) !== null };
  }
  if (kind === "events") {
    const e = await getPublishedEvent(slug);
    return e && { id: e.id, table: "event_registrations", column: "event_id", owned: "/account", title: e.title, image: e.bannerPath, price: paidPrice(e), payable: e.isPaid && Boolean(e.price) };
  }
  if (kind === "certifications") {
    const c = await getPublishedCertification(slug);
    return c && { id: c.id, table: "enrollments", column: "certification_id", owned: "/account", title: c.name, image: c.bannerPath || c.badgePath, price: paidPrice(c), payable: c.isPaid && Boolean(c.price) };
  }
  return null;
}

/** UI only: nothing here charges anyone or grants access. The Razorpay order and signature check get added server-side later. */
export default async function CheckoutPage({ params, searchParams }: { params: Promise<{ kind: string; slug: string }>; searchParams: Promise<{ preview?: string }> }) {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const { kind, slug } = await params;
  const item = await load(kind, slug);
  if (!item) notFound();
  const back = `/${kind}/${slug}`;
  if (!item.payable) redirect(back);
  let mine = (await serverClient()).from(item.table).select("id").eq("user_id", user.userId).eq(item.column, item.id);
  if (item.table === "event_registrations") mine = mine.neq("status", "cancelled");
  if ((await mine.limit(1)).data?.length) redirect(item.owned);
  const { preview } = await searchParams;
  return (
    <section className="light-surface py-10 sm:py-16" aria-labelledby="checkout-title">
      <div className="container-x grid max-w-5xl gap-4 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] bg-[#141414] p-6 text-[#fafafa] on-dark [--ink-muted:#a3a3a3] [--line:#2e2e2e] sm:p-8">
          <Cover path={item.image} className="h-44 rounded-[var(--radius)]" />
          <h1 id="checkout-title" className="display mt-6 text-3xl sm:text-4xl">{item.title}</h1>
          <dl className="mt-8 flex items-baseline justify-between border-t border-line pt-5">
            <dt className="text-muted">Total</dt>
            <dd className="display text-4xl">{item.price}</dd>
          </dl>
        </div>
        <PayPanel price={item.price} name={user.fullName} email={user.email} back={back}
          preview={process.env.NODE_ENV !== "production" && (preview === "success" || preview === "failure") ? preview : undefined} />
      </div>
    </section>
  );
}
