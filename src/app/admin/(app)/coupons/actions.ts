"use server";
import { logActivity } from "@/lib/admin/activity";
import { goto, str } from "@/lib/admin/action-kit";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

const PATH = "/admin/coupons";
const whole = (v: string) => (/^\d{1,9}$/.test(v) ? Number(v) : NaN);

export async function createCoupon(fd: FormData) {
  const admin = await requireRole(ADMIN);
  const code = str(fd, "code", 40).toUpperCase(), kind = str(fd, "kind", 10), value = whole(str(fd, "value", 12));
  const expires = str(fd, "expires_on", 10), uses = str(fd, "max_uses", 12);
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) goto(PATH, "error", "Use 3 to 40 letters, numbers, dashes or underscores for the code, with no spaces.");
  if (kind !== "percent" && kind !== "amount") goto(PATH, "error", "Choose percent or rupees off.");
  if (kind === "percent" && !(value >= 1 && value <= 100)) goto(PATH, "error", "A percent discount is a whole number from 1 to 100.");
  if (kind === "amount" && !(value >= 1)) goto(PATH, "error", "A rupee discount is a whole number above 0.");
  if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) goto(PATH, "error", "Pick the last valid day from the calendar, or leave it empty.");
  if (uses && !(whole(uses) >= 1)) goto(PATH, "error", "Maximum uses is a whole number above 0, or empty for no limit.");
  const { data, error } = await (await serverClient()).from("coupons")
    .insert({ code, [kind === "percent" ? "percent_off" : "amount_off"]: value, expires_on: expires || null, max_uses: uses ? whole(uses) : null })
    .select("id");
  if (error || !data?.length) goto(PATH, "error", error?.code === "23505" ? "That code already exists." : "The coupon could not be saved.");
  await logActivity(admin, "coupon.create", "coupon", data![0].id as string, code);
  goto(PATH, "saved");
}

export async function setCouponActive(fd: FormData) {
  const admin = await requireRole(ADMIN);
  const id = str(fd, "id", 40), active = str(fd, "active", 1) === "1";
  if (!isUuid(id)) goto(PATH, "error", "That coupon could not be found.");
  const { data, error } = await (await serverClient()).from("coupons").update({ is_active: active }).eq("id", id).select("code");
  if (error || !data?.length) goto(PATH, "error", "The coupon could not be changed.");
  await logActivity(admin, active ? "coupon.activate" : "coupon.deactivate", "coupon", id, data![0].code as string);
  goto(PATH, "saved");
}

export async function deleteCoupon(fd: FormData) {
  const admin = await requireRole(ADMIN);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto(PATH, "error", "That coupon could not be found.");
  const { error } = await (await serverClient()).from("coupons").delete().eq("id", id);
  if (error) goto(PATH, "error", "The coupon could not be deleted.");
  await logActivity(admin, "coupon.delete", "coupon", id);
  goto(PATH, "saved");
}
