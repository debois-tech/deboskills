/**
 * Until Razorpay is wired up, "Pay" grants access without charging. On in `npm run dev`; a production build needs
 * PAYMENTS_TEST_MODE=1, and a deployment marked APP_ENV=production never has it.
 */
export const testPayments = () => process.env.APP_ENV !== "production" && (process.env.NODE_ENV !== "production" || process.env.PAYMENTS_TEST_MODE === "1");
