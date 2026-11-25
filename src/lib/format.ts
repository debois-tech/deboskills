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

/** "12 January 2027, 10:30 am" in India time, from an ISO timestamp. */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" });

/** A value for <input type="datetime-local"> (India time) from an ISO timestamp. */
export const toLocalInput = (iso: string | null) => (iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).replace(" ", "T").slice(0, 16) : "");

/** An ISO timestamp from a datetime-local value read as India time; null for empty or invalid. */
export function fromLocalInput(v: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00+05:30`);
  return Number.isNaN(+d) ? null : d.toISOString();
}
