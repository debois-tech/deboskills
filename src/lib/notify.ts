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

/** One plain-text email. Never throws; false when mail is not configured or sending failed. */
async function sendMail(opts: { to: string[]; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.LEAD_EMAIL_FROM;
  if (!key || !from || !opts.to.length) { console.warn("sendMail: RESEND_API_KEY or LEAD_EMAIL_FROM is not set (or no recipient); no email sent."); return false; }
  try {
    const { error } = await new Resend(key).emails.send({ from, to: opts.to, subject: opts.subject.replace(/[\r\n]+/g, " ").slice(0, 150), text: opts.text, ...(opts.replyTo ? { replyTo: opts.replyTo } : {}) });
    if (error) { console.error("sendMail", error.message); return false; }
    return true;
  } catch (e) {
    console.error("sendMail", e instanceof Error ? e.message : e);
    return false;
  }
}

const teamInbox = () => (process.env.LEAD_EMAIL_TO ?? "").split(",").map((s) => s.trim()).filter(Boolean);

/** Tells the team about a new application and sends the applicant a confirmation with their reference. Both are best effort: the application is already saved. */
export async function notifyNewApplication(a: LeadInput, info: { applicationId: string; programTitle: string; batchCode: string; batchDropped?: boolean }): Promise<void> {
  await Promise.all([sendMail({
    to: teamInbox(), replyTo: a.email, subject: `New application: ${oneLine(a.name)}`,
    text: [
      `New application on ${SITE.name}`, "",
      `Name: ${oneLine(a.name)}`, `Phone: ${oneLine(a.phone)}`, `Email: ${oneLine(a.email)}`,
      `Program: ${info.programTitle || "No preference"}`, info.batchCode ? `Preferred batch: ${info.batchCode}` : info.batchDropped ? "Preferred batch: requested batch unavailable" : "",
      a.organization ? `College or organisation: ${oneLine(a.organization)}` : "", a.education ? `Education: ${oneLine(a.education)}` : "",
      a.message ? `\nMessage:\n${a.message}` : "", "", `Open in the dashboard: ${SITE.url}/admin/applications/${info.applicationId}`,
    ].filter((l, i, arr) => l !== "" || arr[i - 1] !== "").join("\n"),
  }),
  sendMail({
    to: [a.email], subject: `We received your application to ${SITE.name}`, replyTo: SITE.email || undefined,
    text: [
      "Hello,", "",
      `Thank you for applying${info.programTitle ? ` to ${info.programTitle}` : ""} at ${SITE.name}. We have your application. Any follow-up uses this email address or the phone number you gave.`, "",
      `Your application reference: ${info.applicationId}`, "Keep it for your records.", "",
      SITE.name,
    ].join("\n"),
  })]);
}

/** Tells the team about a new internship application and sends the applicant a confirmation with their reference. Best effort: the application is already saved. */
export async function notifyNewInternshipApplication(a: { name: string; email: string; phone: string; college: string; education: string; skills: string; linkedin: string; github: string; message: string }, info: { applicationId: string; internshipTitle: string }): Promise<void> {
  await sendMail({
    to: teamInbox(), replyTo: a.email, subject: `New internship application: ${oneLine(a.name)}`,
    text: [
      `New internship application on ${SITE.name}`, "",
      `Internship: ${info.internshipTitle}`, `Name: ${oneLine(a.name)}`, `Phone: ${oneLine(a.phone)}`, `Email: ${oneLine(a.email)}`, `College: ${oneLine(a.college)}`,
      a.education ? `Education: ${oneLine(a.education)}` : "", a.skills ? `Skills: ${oneLine(a.skills)}` : "",
      a.linkedin ? `LinkedIn: ${oneLine(a.linkedin)}` : "", a.github ? `GitHub or portfolio: ${oneLine(a.github)}` : "",
      a.message ? `\nMessage:\n${a.message}` : "", "", `Open in the dashboard (the resume is there): ${SITE.url}/admin/internship-applications/${info.applicationId}`,
    ].filter((l, i, arr) => l !== "" || arr[i - 1] !== "").join("\n"),
  });
  await sendMail({
    to: [a.email], subject: `We received your internship application to ${SITE.name}`, replyTo: SITE.email || undefined,
    text: [
      "Hello,", "",
      `Thank you for applying for ${info.internshipTitle} at ${SITE.name}. We have your application and resume. Any follow-up uses this email address or the phone number you gave.`, "",
      `Your application reference: ${info.applicationId}`, "Keep it for your records.", "",
      SITE.name,
    ].join("\n"),
  });
}

/** Tells the event team about a registration and sends the registrant a confirmation. Best effort: the registration is already saved. */
export async function notifyNewEventRegistration(r: { name: string; email: string; phone: string; organization: string }, info: { registrationId: string; eventTitle: string; startsAt: string | null; venue: string }): Promise<void> {
  const when = info.startsAt ? new Date(info.startsAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " (India time)" : "";
  await sendMail({
    to: teamInbox(), replyTo: r.email, subject: `New event registration: ${oneLine(r.name)}`,
    text: [
      `New registration on ${SITE.name}`, "", `Event: ${info.eventTitle}`, `Name: ${oneLine(r.name)}`, `Phone: ${oneLine(r.phone)}`, `Email: ${oneLine(r.email)}`,
      r.organization ? `College or organisation: ${oneLine(r.organization)}` : "", "", `Open in the dashboard: ${SITE.url}/admin/event-registrations`,
    ].filter((l, i, arr) => l !== "" || arr[i - 1] !== "").join("\n"),
  });
  await sendMail({
    to: [r.email], subject: `You are registered: ${info.eventTitle}`, replyTo: SITE.email || undefined,
    text: [
      "Hello,", "", `You are registered for ${info.eventTitle} at ${SITE.name}.`,
      when ? `When: ${when}` : "", info.venue ? `Where: ${oneLine(info.venue)}` : "", "",
      `Your registration reference: ${info.registrationId}`, "Keep it for your records.", "", SITE.name,
    ].filter((l, i, arr) => l !== "" || arr[i - 1] !== "").join("\n"),
  });
}
