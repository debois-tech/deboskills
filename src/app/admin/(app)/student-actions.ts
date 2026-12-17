"use server";
import { after } from "next/server";
import { logActivity } from "@/lib/admin/activity";
import { sendTicketEmail } from "@/lib/notify";
import { goto, refreshPublic, str } from "@/lib/admin/action-kit";
import { ADMIN, requireRole } from "@/lib/admin/auth";
import { money, slugify } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

const TAGS = "/admin/tags", PAY = "/admin/payments";

export async function saveTag(fd: FormData) {
  const admin = await requireRole(ADMIN);
  const id = str(fd, "id", 40), name = str(fd, "name", 60), slug = slugify(name);
  if (id && !isUuid(id)) goto(TAGS, "error", "That tag could not be found.");
  if (!name || !slug) goto(TAGS, "error", "Enter a tag name using letters or numbers.");
  const sb = await serverClient();
  const res = id ? await sb.from("tags").update({ name }).eq("id", id).select("id") : await sb.from("tags").insert({ name, slug }).select("id");
  if (res.error) goto(TAGS, "error", res.error.code === "23505" ? "That tag already exists." : "The tag could not be saved.");
  if (!res.data?.length) goto(TAGS, "error", "That tag could not be found.");
  await logActivity(admin, id ? "tag.update" : "tag.create", "tag", res.data![0].id as string, name);
  refreshPublic();
  goto(TAGS, "saved");
}

export async function deleteTag(fd: FormData) {
  const admin = await requireRole(ADMIN);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto(TAGS, "error", "That tag could not be found.");
  const { error } = await (await serverClient()).from("tags").delete().eq("id", id);
  if (error) goto(TAGS, "error", "The tag could not be deleted.");
  await logActivity(admin, "tag.delete", "tag", id);
  refreshPublic();
  goto(TAGS, "saved");
}

/** Gives a signed-up person a program, a certification or an event ticket, for payments taken outside the site. */
export async function grantAccess(_prev: { error?: string } | undefined, fd: FormData): Promise<{ error: string }> {
  const admin = await requireRole(ADMIN);
  const email = str(fd, "email", 254).toLowerCase();
  const [kind, target] = str(fd, "target", 60).split(":");
  if (!email) return { error: "Enter the student's email." };
  if (!["program", "certification", "event"].includes(kind) || !isUuid(target ?? "")) return { error: "Choose what to give access to." };
  const errors: Record<string, string> = {};
  const amount = money(fd, "amount", errors, "The amount") ?? 0;
  if (errors.amount) return { error: errors.amount };
  const sb = await serverClient();
  const { data: who } = await sb.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!who) return { error: "No account uses that email. Ask them to sign up first." };
  if (kind === "event") {
    const res = await sb.rpc("grant_event_ticket", { p_event: target, p_user: who!.id });
    if (res.error) return { error: /no account/.test(res.error.message) ? "That account is deactivated." : "The ticket could not be given." };
    const t = res.data as { ticket_code: string; is_new: boolean; email: string; name: string; event_title: string; starts_at: string | null; venue: string };
    if (!t.is_new) return { error: "They already have a ticket for that event." };
    after(() => sendTicketEmail(t));
    await logActivity(admin, "ticket.grant", "event", target, amount ? `${email}, paid ₹${amount}` : email);
    return goto(PAY, "saved", String(Date.now()));
  }
  const { data, error } = await sb.from("enrollments").insert({ user_id: who!.id, [kind === "program" ? "program_id" : "certification_id"]: target, amount, source: "admin" }).select("id");
  if (error || !data?.length) return { error: error?.code === "23505" ? "They already have access to that." : "Access could not be given." };
  await logActivity(admin, "enrollment.grant", "enrollment", data![0].id as string, email);
  return goto(PAY, "saved", String(Date.now()));
}

export async function revokeAccess(fd: FormData) {
  const admin = await requireRole(ADMIN);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto(PAY, "error", "That enrollment could not be found.");
  const { error } = await (await serverClient()).from("enrollments").delete().eq("id", id);
  if (error) goto(PAY, "error", "Access could not be removed.");
  await logActivity(admin, "enrollment.revoke", "enrollment", id);
  goto(PAY, "saved");
}
