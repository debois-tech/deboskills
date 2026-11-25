/** Whole rupees as "₹12,500" (Indian digit grouping). */
export const formatInr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** "12 Jan 2027" style date from a YYYY-MM-DD string, in India time. */
export const formatDate = (iso: string) =>
  new Date(iso + "T00:00:00+05:30").toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

/** Blank-line separated paragraphs of a plain-text field. */
export const paragraphs = (text: string) => text.split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);

/** The price a learner pays and, when discounted, the struck-through list price. Null when no fee is published. */
export function priceOf(p: { feeAmount: number | null; discountedFeeAmount: number | null }) {
  const pay = p.discountedFeeAmount ?? p.feeAmount;
  return pay == null ? null : { pay: formatInr(pay), list: p.discountedFeeAmount != null && p.feeAmount != null && p.feeAmount > p.discountedFeeAmount ? formatInr(p.feeAmount) : "" };
}
