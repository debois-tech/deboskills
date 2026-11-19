import { isUuid } from "@/lib/ids";

/** Filters shared by the lead list and the CSV export, so what you see is exactly what you export. */
export type LeadFilters = { q: string; status: string; program: string };

export const LEAD_STATUS_VALUES = ["new", "contacted", "interested", "counselling_scheduled", "application_started", "enrolled", "not_interested", "lost"] as const;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseLeadFilters(sp: Record<string, string | string[] | undefined>): LeadFilters {
  const status = one(sp.status), program = one(sp.program);
  return {
    // PostgREST reads , ( ) : * % \ " inside an or() string as syntax, so they are dropped from the search text.
    q: one(sp.q).replace(/[,()%*\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
    status: (LEAD_STATUS_VALUES as readonly string[]).includes(status) ? status : "",
    program: isUuid(program) ? program : "",
  };
}

/** The `or()` string for the text search, or "" when there is none. */
export const searchClause = (q: string) => (q ? `name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%` : "");

export const filterQuery = (f: LeadFilters) => new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
