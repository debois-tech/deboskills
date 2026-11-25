import { parseEventRegistration, validateEventRegistration } from "@/lib/events";
import { notifyNewEventRegistration } from "@/lib/notify";
import { handleSubmission } from "@/lib/submissions/handle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public event registration endpoint. Same safety pipeline as every public form; the database function takes the seat under a lock. */
export const POST = (req: Request) =>
  handleSubmission(req, {
    key: "event",
    formKey: "event",
    maxPerWindow: Number(process.env.LEAD_RATE_LIMIT) || 8,
    maxBytes: 20_000,
    parse: parseEventRegistration,
    isBot: (r) => Boolean(r.website),
    validate: validateEventRegistration,
    rpc: "submit_event_registration",
    args: (r) => ({
      p: {
        event_slug: r.event, name: r.name, email: r.email, phone: r.phone, organization: r.organization, source: r.source,
        utm_source: r.utm.source, utm_medium: r.utm.medium, utm_campaign: r.utm.campaign, utm_term: r.utm.term, utm_content: r.utm.content,
      },
    }),
    mapError: (e) => (e.message === "closed" ? { status: 409, code: "closed" } : e.message === "full" ? { status: 409, code: "full" } : e.code === "23505" ? { status: 409, code: "already_registered" } : null),
    after: (r, d, form) => notifyNewEventRegistration(r, { registrationId: String(d.registration_id), eventTitle: String(d.event_title ?? ""), startsAt: d.starts_at ? String(d.starts_at) : null, venue: String(d.venue ?? "") }, form.emails),
    respond: (d) => ({ registrationId: String(d.registration_id) }),
  });
