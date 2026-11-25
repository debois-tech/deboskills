import "server-only";
import { Resend } from "resend";
import { INTENTS, SITE } from "@/content/site";
import type { LeadInput } from "./leads";

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim().slice(0, 120);

/**
 * Emails the team about a new or repeat enquiry. Plain text only (nothing the visitor typed is ever rendered as HTML), and every
 * header value is single-line. Never throws: the lead is already saved, so a mail failure is logged and reported to the caller as false.
 */
export async function notifyNewLead(lead: LeadInput, info: { leadId: string; isNew: boolean; programTitle: string; certificationName: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.LEAD_EMAIL_FROM;
  const to = (process.env.LEAD_EMAIL_TO ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!key || !from || !to.length) { console.warn("notifyNewLead: RESEND_API_KEY, LEAD_EMAIL_FROM or LEAD_EMAIL_TO is not set; no email sent."); return false; }
  const kind = INTENTS.find((i) => i.value === lead.intent)?.label ?? lead.intent;
  const text = [
    `${info.isNew ? "New lead" : "Repeat enquiry"} on ${SITE.name}`,
    "",
    `Name: ${oneLine(lead.name)}`,
    `Phone: ${oneLine(lead.phone)}`,
    `Email: ${oneLine(lead.email)}`,
    `Type: ${kind}`,
    `Program: ${info.programTitle || "No preference"}`,
    info.certificationName ? `Certification: ${info.certificationName}` : "",
    lead.organization ? `Organisation: ${oneLine(lead.organization)}` : "",
    lead.message ? `\nMessage:\n${lead.message}` : "",
    "",
    `Open in the dashboard: ${SITE.url}/admin/leads/${info.leadId}`,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  try {
    const { error } = await new Resend(key).emails.send({
      from, to, replyTo: lead.email, subject: `${info.isNew ? "New lead" : "Repeat enquiry"}: ${oneLine(lead.name)}`, text,
    });
    if (error) { console.error("notifyNewLead", error.message); return false; }
    return true;
  } catch (e) {
    console.error("notifyNewLead", e instanceof Error ? e.message : e);
    return false;
  }
}
