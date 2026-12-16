import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PayPanel } from "@/components/bento/PayPanel";
import { Cover } from "@/components/bento/Tiles";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { getPublishedCertification, getPublishedEvent, getPublishedProgram } from "@/lib/data/public";
import { paidPrice, programPrice } from "@/lib/student/items";
import { priceOf } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function load(kind: string, slug: string) {
  if (kind === "programs") {
    const p = await getPublishedProgram(slug);
    return p && { title: p.title, image: p.imagePath || p.bannerPath, price: programPrice(p), payable: p.isPaid && priceOf(p) !== null };
  }
  if (kind === "events") {
    const e = await getPublishedEvent(slug);
    return e && { title: e.title, image: e.bannerPath, price: paidPrice(e), payable: e.isPaid && Boolean(e.price) };
  }
  if (kind === "certifications") {
    const c = await getPublishedCertification(slug);
    return c && { title: c.name, image: c.bannerPath || c.badgePath, price: paidPrice(c), payable: c.isPaid && Boolean(c.price) };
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
  const { preview } = await searchParams;
  return (
    <section className="light-surface py-10 sm:py-16" aria-labelledby="checkout-title">
      <div className="container-x grid max-w-5xl gap-4 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] bg-paper p-6 text-ink on-dark sm:p-8">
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
