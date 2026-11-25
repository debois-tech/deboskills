import { isUuid } from "@/lib/ids";

/** Filters shared by the application list and the CSV export, so what you see is exactly what you export. */
export type ApplicationFilters = { q: string; status: string; program: string; batch: string };

export const APPLICATION_STATUS_VALUES = [
  "new", "contacted", "counselling_scheduled", "follow_up_required", "qualified", "payment_pending", "enrolled", "rejected", "closed",
] as const;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseApplicationFilters(sp: Record<string, string | string[] | undefined>): ApplicationFilters {
  const status = one(sp.status), program = one(sp.program), batch = one(sp.batch);
  return {
    // PostgREST reads , ( ) : * % \ " inside an or() string as syntax, so they are dropped from the search text.
    q: one(sp.q).replace(/[,()%*\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
    status: (APPLICATION_STATUS_VALUES as readonly string[]).includes(status) ? status : "",
    program: isUuid(program) ? program : "",
    batch: isUuid(batch) ? batch : "",
  };
}

/** A page number from the URL: a whole number from 1, anything else is page 1. */
export const pageParam = (v: string | string[] | undefined) => { const s = one(v); return /^\d{1,6}$/.test(s) ? Math.max(1, Number(s)) : 1; };

export const applicationFilterQuery = (f: ApplicationFilters) => new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
