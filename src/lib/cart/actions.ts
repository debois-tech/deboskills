"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { isUuid } from "@/lib/ids";
import { sendTicketEmail } from "@/lib/notify";
import { serverClient } from "@/lib/supabase/server";
import { grantTestPayment } from "@/lib/submissions/test-payment";
import type { CartItem, CartKind } from "./store";
import { testPayments } from "./test-mode";

export type CartLine = {
  kind: CartKind; id: string; slug: string; title: string; image: string;
  /** whole rupees; null when the price is on request */
  price: number | null;
  /** the struck-through list price of a discounted program */
  list: number | null;
  /** only "ok" lines are counted in the totals and granted at checkout */
  status: "ok" | "owned" | "closed" | "full" | "on_request" | "unavailable";
};
export type Quote = { lines: CartLine[]; subtotal: number; discount: number; total: number; coupon: string | null; coupon_error: "login" | "invalid" | null };

const clean = (items: CartItem[]) => (Array.isArray(items) ? items.slice(0, 50) : []).filter((x) => isUuid(x?.id)).map((x) => ({ kind: x.kind, id: x.id }));
const cleanCode = (code: string) => String(code ?? "").trim().slice(0, 40);

/** Prices the cart. Works signed out too, except for the coupon (coupon_error "login"). */
export async function quoteCart(items: CartItem[], code = ""): Promise<{ quote: Quote } | { error: string }> {
  if (!supabaseConfigured()) return { error: "The cart is not connected to a database yet." };
  const { data, error } = await (await serverClient()).rpc("cart_quote", { p_items: clean(items), p_code: cleanCode(code) });
  if (error) {
    console.error("quoteCart", error.message);
    if (error.code === "PGRST202" && process.env.NODE_ENV !== "production") return { error: "Your database is missing the cart update. Run `npm run migrate:deploy`, then try again." };
    return { error: "We could not load your cart just now. Please try again." };
  }
  return { quote: data as Quote };
}

/** Unlocks a cart whose total is zero. The database works the total out again and refuses anything with money left to pay. Needs a signed-in person. */
export async function checkoutFree(items: CartItem[], code = ""): Promise<{ granted: number } | { error: string }> {
  await requireRole(ROLES);
  return finish(await (await serverClient()).rpc("cart_checkout_free", { p_items: clean(items), p_code: cleanCode(code) }));
}

/** Stands in for Razorpay until it is wired up: grants a paid cart without taking money, and only while testPayments() is on. */
export async function checkoutTest(items: CartItem[], code = ""): Promise<{ granted: number } | { error: string }> {
  const user = await requireRole(ROLES);
  if (!testPayments()) return { error: "Online payments are not open yet." };
  return finish(await grantTestPayment(user.userId, clean(items), cleanCode(code)));
}

function finish({ data, error }: { data: unknown; error: { message: string } | null }): { granted: number } | { error: string } {
  if (error) {
    console.error("checkout", error.message);
    const m = error.message;
    return { error: /coupon/.test(m) ? "That coupon code is no longer valid." : /payment/.test(m) ? "The total has changed and now needs a payment. Refresh your cart." : /empty/.test(m) ? "Nothing in your cart can be added right now." : "We could not complete this just now. Please try again." };
  }
  const res = data as { granted: number; tickets: Parameters<typeof sendTicketEmail>[0][] };
  if (res.tickets.length) after(() => Promise.all(res.tickets.map((t) => sendTicketEmail(t))));
  revalidatePath("/account", "layout");
  return { granted: res.granted };
}
