import "server-only";
import { SAMPLE, supabaseConfigured } from "@/lib/data/mode";
import { rateLimit as perInstance } from "@/lib/ratelimit";
import { serviceClient } from "./service";

/**
 * Is this visitor still within their allowance? One shared counter in the database (rate_limit_hit), so the limit holds across every server
 * instance. With no database, or if the database does not answer, it falls back to the per-instance in-memory limiter: a hiccup must never
 * lock people out of the forms, and the fallback still blunts bursts. Lives here because it uses the service-role key.
 */
export async function allow(key: string, max: number, windowSeconds = 600): Promise<boolean> {
  if (SAMPLE || !supabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return perInstance(key, max, windowSeconds * 1000);
  try {
    const { data, error } = await serviceClient().rpc("rate_limit_hit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
    if (!error && typeof data === "boolean") return data;
    console.error("rate_limit_hit", error?.message);
  } catch (e) {
    console.error("rate_limit_hit", e instanceof Error ? e.message : e);
  }
  return perInstance(key, max, windowSeconds * 1000);
}
