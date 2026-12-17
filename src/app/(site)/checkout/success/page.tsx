import type { Metadata } from "next";
import { SuccessView } from "@/components/cart/SuccessView";

export const metadata: Metadata = { title: "You are in", robots: { index: false, follow: false } };

export default function CheckoutSuccessPage() {
  return <SuccessView />;
}
