import "server-only";
import { testPayments } from "@/lib/cart/test-mode";
import { serviceClient } from "./service";

/** The one use of cart_checkout_test. Lives here because only this folder may hold the service-role key. `userId` must come from the session. */
export async function grantTestPayment(userId: string, items: { kind: string; id: string }[], code: string) {
  if (!testPayments()) return { data: null, error: { message: "payments are not in test mode" } };
  return serviceClient().rpc("cart_checkout_test", { p_user: userId, p_items: items, p_code: code });
}
