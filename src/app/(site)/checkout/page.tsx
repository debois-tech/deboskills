import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutView } from "@/components/cart/CheckoutView";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { testPayments } from "@/lib/cart/test-mode";
import { supabaseConfigured } from "@/lib/data/mode";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Nothing here charges anyone yet. In test mode "Pay" grants access; the Razorpay order and signature check replace that later. */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ code?: string | string[]; preview?: string }> }) {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const { code, preview } = await searchParams;
  return (
    <CheckoutView code={typeof code === "string" ? code : ""} name={user.fullName} email={user.email} test={testPayments()}
      preview={process.env.NODE_ENV !== "production" && preview === "failure" ? preview : undefined} />
  );
}
