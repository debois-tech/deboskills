import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutView } from "@/components/cart/CheckoutView";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** UI only: nothing here charges anyone or grants access. The Razorpay order and signature check get added server-side later. */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ code?: string | string[]; preview?: string }> }) {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const { code, preview } = await searchParams;
  return (
    <CheckoutView code={typeof code === "string" ? code : ""} name={user.fullName} email={user.email}
      preview={process.env.NODE_ENV !== "production" && (preview === "success" || preview === "failure") ? preview : undefined} />
  );
}
