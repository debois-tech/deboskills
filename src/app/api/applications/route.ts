import { parseLead, validateLead } from "@/lib/leads";
import { normalisePhone } from "@/lib/submissions/fields";
import { notifyNewApplication } from "@/lib/notify";
import { handleSubmission } from "@/lib/submissions/handle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public application endpoint (apply as a learner). Same safety pipeline as every public form; this file only says what is different. */
export const POST = (req: Request) =>
  handleSubmission(req, {
    // One shared budget with the enquiry form, so a visitor cannot double it by using both.
    key: "lead",
    formKey: "application",
    maxPerWindow: Number(process.env.LEAD_RATE_LIMIT) || 8,
    maxBytes: 20_000,
    parse: parseLead,
    isBot: (a) => Boolean(a.website),
    validate: validateLead,
    rpc: "submit_application",
    args: (a) => ({
      p: {
        name: a.name, phone: a.phone, phone_normalised: normalisePhone(a.phone), email: a.email,
        program_slug: a.program, certification_slug: a.certification, batch_id: a.batch, education: a.education,
        organization: a.organization, message: a.message, source: a.source,
        utm_source: a.utm.source, utm_medium: a.utm.medium, utm_campaign: a.utm.campaign, utm_term: a.utm.term, utm_content: a.utm.content,
      },
    }),
    // A repeat within minutes returns the existing application, so no second set of emails goes out.
    after: async (a, r, form) => { if (r.duplicate !== true) await notifyNewApplication(a, { applicationId: String(r.application_id), programTitle: String(r.program_title ?? ""), batchCode: String(r.batch_code ?? ""), batchDropped: r.batch_dropped === true }, form.emails); },
    respond: (r) => ({ applicationId: String(r.application_id), batchDropped: r.batch_dropped === true }),
  });
