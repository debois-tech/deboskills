import { AdminTitle, Notice, Pill, TableWrap, adminButton, adminButtonQuiet, adminField, adminLabel, td, th } from "@/components/admin/ui";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { formatDate, formatInr } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";
import { createCoupon, deleteCoupon, setCouponActive } from "./actions";

export const metadata = { title: "Coupons" };

type Row = { id: string; code: string; percent_off: number | null; amount_off: number | null; expires_on: string | null; max_uses: number | null; uses: number; is_active: boolean; used_by: string[] | null };

function state(c: Row, today: string) {
  if (!c.is_active) return "Off";
  if (c.expires_on && c.expires_on < today) return "Expired";
  if (c.max_uses !== null && c.uses >= c.max_uses) return "Used up";
  return "Active";
}

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole(ADMIN);
  const { saved, error } = await searchParams;
  const sb = await serverClient();
  const list = await sb.from("coupons").select("id, code, percent_off, amount_off, expires_on, max_uses, uses, is_active, used_by").order("code");
  if (list.error) console.error("coupons", list.error.message);
  const rows = (list.data ?? []) as Row[];
  const users = [...new Set(rows.flatMap((c) => c.used_by ?? []))];
  const people = users.length ? await sb.from("profiles").select("id, email").in("id", users) : null;
  const email = new Map((people?.data ?? []).map((u) => [u.id as string, u.email as string]));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
  const field = `${adminField} font-normal`;
  return (
    <>
      <AdminTitle title="Coupons" lead="Students enter a code in their cart. A code that brings the total to ₹0 gives access straight away, without a payment." />
      {saved && <Notice kind="ok">Saved.</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <form action={createCoupon} className="grid max-w-5xl items-end gap-3 rounded-[var(--radius-lg)] border border-line bg-wash p-5 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_0.8fr_1fr_0.8fr_auto]">
        <label className={adminLabel}>Code<input name="code" required minLength={3} maxLength={40} pattern="[A-Za-z0-9_\-]+" title="Letters, numbers, dashes or underscores, no spaces" placeholder="WELCOME20" autoComplete="off" className={`${field} font-mono uppercase`} /></label>
        <label className={adminLabel}>Discount
          <select name="kind" className={field}><option value="percent">Percent off</option><option value="amount">Rupees off (₹)</option></select>
        </label>
        <label className={adminLabel}>Value<input name="value" required inputMode="numeric" placeholder="20" className={field} /></label>
        <label className={adminLabel}>Last valid day <span className="font-normal text-muted">(optional)</span><input name="expires_on" type="date" min={today} className={field} /></label>
        <label className={adminLabel}>Max uses <span className="font-normal text-muted">(optional; each student can use a code once)</span><input name="max_uses" inputMode="numeric" className={field} /></label>
        <button type="submit" className={adminButton}>Add code</button>
      </form>
      {list.error ? <div className="mt-8"><Notice kind="error">The coupons could not be loaded. If this is new, the cart and coupons database migration has not been applied yet.</Notice></div>
      : rows.length === 0 ? <p className="mt-8 text-muted">No coupon codes yet.</p> : (
        <div className="mt-8 pb-10"><TableWrap label="Coupons">
          <table className="w-full min-w-[820px] text-[15px]">
            <thead><tr><th className={th}>Code</th><th className={th}>Discount</th><th className={th}>Last valid day</th><th className={th}>Uses</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((c) => {
                const s = state(c, today);
                return (
                  <tr key={c.id}>
                    <td className={`${td} font-mono font-semibold`}>{c.code}</td>
                    <td className={td}>{c.percent_off !== null ? `${c.percent_off}% off` : `${formatInr(c.amount_off ?? 0)} off`}</td>
                    <td className={td}>{c.expires_on ? formatDate(c.expires_on) : "No end date"}</td>
                    <td className={`${td} tabular-nums`}>
                      {c.uses}{c.max_uses !== null ? ` of ${c.max_uses}` : ""}
                      {(c.used_by ?? []).length > 0 && (
                        <details className="text-sm">
                          <summary className="min-h-11 cursor-pointer content-center font-semibold underline underline-offset-4">Who</summary>
                          <ul className="space-y-1 text-muted">{(c.used_by ?? []).map((id, i) => <li key={i} className="break-all">{email.get(id) ?? "Deleted account"}</li>)}</ul>
                        </details>
                      )}
                    </td>
                    <td className={td}><Pill tone={s === "Active" ? "good" : s === "Off" ? "plain" : "warn"}>{s}</Pill></td>
                    <td className={td}>
                      <div className="flex flex-wrap items-start justify-end gap-3">
                        <form action={setCouponActive}>
                          <input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={c.is_active ? "0" : "1"} />
                          <button type="submit" className={adminButtonQuiet}>{c.is_active ? "Turn off" : "Turn on"}<span className="sr-only"> {c.code}</span></button>
                        </form>
                        <details>
                          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">Delete<span className="sr-only"> {c.code}</span></summary>
                          <form action={deleteCoupon}><input type="hidden" name="id" value={c.id} /><button type="submit" className="min-h-11 text-sm font-semibold text-error underline underline-offset-4">Yes, delete {c.code}</button></form>
                        </details>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap></div>
      )}
    </>
  );
}
