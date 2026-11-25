import "server-only";
import { serverClient } from "@/lib/supabase/server";
import type { Admin } from "./auth";

/**
 * Append one row to the activity log, in the signed-in admin's name (RLS enforces actor_id = the caller).
 * Never throws: a logging hiccup must not undo or block the change the admin just made. Super Admin reads it at /admin/activity-logs.
 */
export async function logActivity(admin: Pick<Admin, "userId">, action: string, entity: string, entityId = "", summary = "") {
  try {
    const { error } = await (await serverClient()).from("activity_logs").insert({ actor_id: admin.userId, action, entity, entity_id: entityId, summary: summary.slice(0, 300) });
    if (error) console.error("activity log failed:", error.message);
  } catch (e) {
    console.error("activity log failed:", e);
  }
}
