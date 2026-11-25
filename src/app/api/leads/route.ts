import { INTENTS } from "@/content/site";
import { parseLead, validateLead } from "@/lib/leads";
import { normalisePhone } from "@/lib/submissions/fields";
import { notifyNewLead } from "@/lib/notify";
import { handleSubmission } from "@/lib/submissions/handle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public enquiry endpoint. The safety pipeline lives in handleSubmission(); this file only says what is different about this form. */
export const POST = (req: Request) =>
  handleSubmission(req, {
    key: "lead",
    formKey: "lead",
    maxPerWindow: Number(process.env.LEAD_RATE_LIMIT) || 8,
    maxBytes: 20_000, // a real submission is well under 5 KB
    parse: parseLead,
    isBot: (lead) => Boolean(lead.website),
    validate: validateLead,
    rpc: "submit_lead",
    args: (lead) => {
      // A plain enquiry that names a certification is filed as a certification enquiry; learner and institution intents keep their own type.
      const intent = INTENTS.some((i) => i.value === lead.intent) ? lead.intent : "enquiry";
      return {
        p: {
          name: lead.name, phone: lead.phone, phone_normalised: normalisePhone(lead.phone), email: lead.email,
          program_slug: lead.program, certification_slug: lead.certification, enquiry_type: lead.certification && intent === "enquiry" ? "certification" : intent,
          organization: lead.organization, message: lead.message, source: lead.source,
          utm_source: lead.utm.source, utm_medium: lead.utm.medium, utm_campaign: lead.utm.campaign, utm_term: lead.utm.term, utm_content: lead.utm.content,
        },
      };
    },
    after: (lead, r, form) => notifyNewLead(lead, {
      leadId: String(r.lead_id), isNew: r.is_new === true, programTitle: String(r.program_title ?? ""), certificationName: String(r.certification_name ?? ""),
    }, form.emails),
  });
