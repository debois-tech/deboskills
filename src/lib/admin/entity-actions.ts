import "server-only";
// Never add "use server" to this file: its functions take a table name from the caller and must stay reachable only through the typed wrappers.
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/admin/activity";
import { goto, refreshPublic, str } from "@/lib/admin/action-kit";
import { requireRole, type Admin, type Role } from "@/lib/admin/auth";
import type { ProgramErrors } from "@/lib/admin/program-form";
import { isUuid } from "@/lib/ids";
import { serverClient } from "@/lib/supabase/server";

/**
 * The save / quick-state / delete pattern shared by the catalogue modules (programs, certifications, internships, events).
 * Each module's "use server" file keeps thin async wrappers (Next requires every export there to be an async function) and passes
 * its own config plus the parts that really differ (form parsing, row mapping, child rows). Everything else is written once here:
 * role check, uuid check, one RPC, error mapping (23505, 23514, 42501), activity log, public refresh, redirect.
 */

export type EntityState = { error?: string; errors?: ProgramErrors } | undefined;

export type Entity = {
  /** Database table, e.g. "internships". */
  table: string;
  /** Singular lower-case noun used in messages and as the activity prefix and entity name, e.g. "internship". */
  noun: string;
  /** Plural for the "no permission to create" message when "noun + s" is wrong ("stories"). */
  plural?: string;
  /** Admin list path, e.g. "/admin/internships". The edit page is `${base}/${id}`. */
  base: string;
  /** Who may do this (an ACCESS entry). */
  access: readonly Role[];
  /** Column holding the display name, used in the delete log ("title" or "name"). */
  labelCol: "title" | "name" | "student_name";
  /** Notice key after a delete. Programs show their own "deleted" notice; the rest reuse "saved". */
  deleteNotice?: "saved" | "deleted";
};

/** What a module's `prepare` returns: form errors to show, or the RPC call to make. */
export type Prepared =
  | { errors: ProgramErrors; error?: string }
  | {
      /** SQL function, e.g. "save_internship". Takes (p_id, p) with p = { is_new, row, ...children }. */
      rpc: string;
      payload: Record<string, unknown>;
      /** Text appended to the activity entry, e.g. "My title (published)". */
      summary: string;
      /** Field errors for a CHECK violation (23514). Without it a check failure shows the generic message. */
      checkErrors?: ProgramErrors;
    };

const FIX = "Fix the highlighted fields and save again.";

export async function saveEntity(cfg: Entity, fd: FormData, prepare: (fd: FormData) => Promise<Prepared>): Promise<EntityState> {
  const admin = await requireRole(cfg.access);
  const rawId = str(fd, "id", 40);
  if (rawId && !isUuid(rawId)) return { error: `That ${cfg.noun} could not be found.` };
  const p = await prepare(fd);
  if ("errors" in p) return { error: p.error ?? FIX, errors: p.errors };

  const id = rawId || randomUUID();
  const saved = await (await serverClient()).rpc(p.rpc, { p_id: id, p: { is_new: !rawId, ...p.payload } });
  if (saved.error) {
    const { code, message } = saved.error;
    // Only records with a web address can clash on it; for the rest (a mentor's program links raced by two saves) fall through to the generic message.
    if (code === "23505" && "slug" in (p.payload.row as object)) return { error: FIX, errors: { slug: `Another ${cfg.noun} already uses that web address.` } };
    if (code === "23514" && p.checkErrors) return { error: FIX, errors: p.checkErrors };
    if (code === "42501") return { error: rawId ? `That ${cfg.noun} was not found (it may have been deleted in another tab), or you do not have permission to change it.` : `You do not have permission to create ${cfg.plural ?? `${cfg.noun}s`}.` };
    return { error: `The ${cfg.noun} could not be saved: ${message}` };
  }
  await logActivity(admin, `${cfg.noun}.${rawId ? "update" : "create"}`, cfg.noun, id, p.summary);
  refreshPublic();
  redirect(`${cfg.base}/${id}?saved=1`);
}

/**
 * Quick state change from a list row. `fields` maps each form field to its allowed values (programs: status; events: status and phase).
 * `guard` may refuse the change with a message (certifications need a provider before publishing).
 */
export async function setEntityState(
  cfg: Entity, fd: FormData, fields: Record<string, readonly string[]>,
  guard?: (id: string, patch: Record<string, string>) => Promise<string | undefined>,
) {
  const admin = await requireRole(cfg.access);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto(cfg.base, "error", `That ${cfg.noun} could not be found.`);
  const patch: Record<string, string> = {};
  for (const [key, allowed] of Object.entries(fields)) {
    const v = str(fd, key, 30);
    if (!v) continue;
    if (!allowed.includes(v)) goto(cfg.base, "error", "That change could not be made.");
    patch[key] = v;
  }
  const last = Object.values(patch).at(-1);
  if (!last) goto(cfg.base, "error", "That change could not be made.");
  const blocked = await guard?.(id, patch);
  if (blocked) goto(cfg.base, "error", blocked);
  const { data, error } = await (await serverClient()).from(cfg.table).update(patch).eq("id", id).select("id");
  if (error || !data?.length) goto(cfg.base, "error", `The ${cfg.noun} could not be updated.`);
  await logActivity(admin, `${cfg.noun}.${last}`, cfg.noun, id);
  refreshPublic();
  goto(cfg.base, "saved");
}

export async function deleteEntity(cfg: Entity, fd: FormData) {
  const admin = await requireRole(cfg.access);
  const id = str(fd, "id", 40);
  if (!isUuid(id)) goto(cfg.base, "error", `That ${cfg.noun} could not be found.`);
  const supabase = await serverClient();
  const { data } = await supabase.from(cfg.table).select(cfg.labelCol).eq("id", id).maybeSingle();
  const { error } = await supabase.from(cfg.table).delete().eq("id", id);
  if (error) goto(`${cfg.base}/${id}`, "error", `The ${cfg.noun} could not be deleted.`);
  await logActivity(admin, `${cfg.noun}.delete`, cfg.noun, id, String((data as Record<string, unknown> | null)?.[cfg.labelCol] ?? ""));
  refreshPublic();
  goto(cfg.base, cfg.deleteNotice ?? "saved");
}

/**
 * Change an application's status and, when the caller may, its owner (counsellor). Shared by training and internship applications.
 * `mayAssign` is false for a Counsellor, who changes status only (the database also refuses a hand-off). The history entry is written by the database.
 */
export async function updateStatusAndOwner(
  cfg: Pick<Entity, "table" | "noun" | "base" | "access">, fd: FormData,
  opts: { statuses: readonly string[]; ownerWord: string; mayAssign: (admin: Admin) => boolean },
) {
  const admin = await requireRole(cfg.access);
  const id = str(fd, "id", 40), status = str(fd, "status", 40), assignee = str(fd, "assignedTo", 40);
  const page = `${cfg.base}/${id}`;
  if (!isUuid(id)) goto(cfg.base, "error", "That application could not be found.");
  if (!opts.statuses.includes(status)) goto(page, "error", "Choose a status from the list.");
  if (assignee && !isUuid(assignee)) goto(page, "error", `Choose a ${opts.ownerWord} from the list.`);
  const assign = opts.mayAssign(admin);
  const { data, error } = await (await serverClient()).from(cfg.table).update(assign ? { status, assigned_to: assignee || null } : { status }).eq("id", id).select("id");
  if (error || !data?.length) goto(page, "error", "The application could not be updated.");
  await logActivity(admin, `${cfg.noun}.${assign ? "update" : "status"}`, cfg.noun, id, status);
  goto(page, "saved");
}
