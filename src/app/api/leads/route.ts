import { NextResponse } from "next/server";
import { INTENTS } from "@/content/site";
import { normalisePhone, parseLead, validateLead } from "@/lib/leads";
import { SAMPLE, supabaseConfigured } from "@/lib/data/mode";
import { notifyNewLead } from "@/lib/notify";
import { rateLimit } from "@/lib/ratelimit";
import { clientIp, sameOrigin } from "@/lib/request";
import { serviceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (status: number, code: string, extra: object = {}) => NextResponse.json({ ok: false, code, ...extra }, { status });

/** Public enquiry endpoint: same-origin only, rate limited, honeypot, validated on the server, saved through submit_lead() with the service-role key. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  if (!rateLimit(`lead:${clientIp(req)}`, Number(process.env.LEAD_RATE_LIMIT) || 8)) return fail(429, "rate_limited");

  // Refuse oversized bodies before reading them (a real submission is well under 5 KB).
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return fail(413, "invalid");
  const text = await req.text();
  if (text.length > 20_000) return fail(413, "invalid");
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return fail(400, "invalid"); }
  const lead = parseLead(raw);
  if (!lead) return fail(400, "invalid");

  // Honeypot: bots fill every field. Pretend it worked and store nothing.
  if (lead.website) return NextResponse.json({ ok: true });

  const errors = validateLead(lead);
  if (Object.keys(errors).length) return fail(400, "invalid", { errors });

  if (SAMPLE || !supabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return fail(503, "not_configured");

  const { data, error } = await serviceClient().rpc("submit_lead", {
    p_name: lead.name, p_phone: lead.phone, p_phone_normalised: normalisePhone(lead.phone), p_email: lead.email,
    p_program_slug: lead.program, p_enquiry_type: INTENTS.some((i) => i.value === lead.intent) ? lead.intent : "enquiry",
    p_organization: lead.organization, p_message: lead.message, p_source: lead.source,
    p_utm_source: lead.utm.source, p_utm_medium: lead.utm.medium, p_utm_campaign: lead.utm.campaign, p_utm_term: lead.utm.term, p_utm_content: lead.utm.content,
  });
  if (error || !data) { console.error("submit_lead", error?.message); return fail(502, "delivery_failed"); }

  const r = data as { lead_id: string; is_new: boolean; program_title: string };
  await notifyNewLead(lead, { leadId: r.lead_id, isNew: r.is_new, programTitle: r.program_title });
  return NextResponse.json({ ok: true });
}
