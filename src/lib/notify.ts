import "server-only";
import { Resend } from "resend";
import { INTENTS, SITE } from "@/content/site";
import { getSiteSettings } from "@/lib/data/site";
import type { LeadInput, TalkInput } from "./leads";

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim().slice(0, 120);
/** Who gets the team mail: the addresses set in /admin/forms for that form, else LEAD_EMAIL_TO. */
const teamInbox = (configured: string[] = []) => (configured.length ? configured : (process.env.LEAD_EMAIL_TO ?? "").split(",").map((s) => s.trim()).filter(Boolean));

/** One plain-text email (nothing the visitor typed is ever rendered as HTML). Never throws: false when mail is not configured or sending failed. */
async function sendMail(opts: { to: string[]; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.LEAD_EMAIL_FROM;
  if (!key || !from || !opts.to.length) { console.warn("sendMail: RESEND_API_KEY, LEAD_EMAIL_FROM or a recipient (LEAD_EMAIL_TO) is not set; no email sent."); return false; }
  try {
    const { error } = await new Resend(key).emails.send({ from, to: opts.to, subject: opts.subject.replace(/[\r\n]+/g, " ").slice(0, 150), text: opts.text, ...(opts.replyTo ? { replyTo: opts.replyTo } : {}) });
    if (error) { console.error("sendMail", error.message); return false; }
    return true;
  } catch (e) {
    console.error("sendMail", e instanceof Error ? e.message : e);
    return false;
  }
}

/** A line, or false to leave it out. "" is a blank separator; blanks never double up or sit at the ends. */
type Row = string | false | null | undefined;
const compose = (rows: Row[]) => rows.filter((r): r is string => typeof r === "string").filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== "")).join("\n").trim();

/** The two lines every applicant confirmation ends with. */
const reference = (label: string, id: string): Row[] => [`Your ${label} reference: ${id}`, "Keep it for your records."];

/**
 * The one email template. Tells the team about a new submission and, when `confirmation` is given, sends the visitor a receipt.
 * Both are best effort: the record is already saved, so a mail failure is logged and never undoes it. Resolves true when the team mail went.
 */
async function notifySubmission(m: {
  title: string; subject: string; replyTo: string; details: Row[];
  /** where the team opens it: a dashboard path */
  open: { path: string; note?: string };
  /** recipients configured for this form; empty means the env default */
  team: string[];
  confirmation?: { to: string; subject: string; body: Row[] };
}): Promise<boolean> {
  const replyTo = (await getSiteSettings()).email; // the contact address from Settings (environment value as the fallback)
  const [team] = await Promise.all([
    sendMail({
      to: teamInbox(m.team), replyTo: m.replyTo, subject: m.subject,
      text: compose([`${m.title} on ${SITE.name}`, "", ...m.details, "", `Open in the dashboard${m.open.note ?? ""}: ${SITE.url}${m.open.path}`]),
    }),
    m.confirmation && sendMail({
      to: [m.confirmation.to], replyTo: replyTo || undefined, subject: m.confirmation.subject,
      text: compose(["Hello,", "", ...m.confirmation.body, "", SITE.name]),
    }),
  ]);
  return team;
}

const message = (text: string) => (text ? `\nMessage:\n${text}` : false);
/** "Label: value" on one line, or false when the value is empty so the row drops out. */
const opt = (label: string, v: string) => (v ? `${label}: ${oneLine(v)}` : false);

/**
 * A "Talk to us" popup lead. Nothing is stored. Goes by email to LEAD_EMAIL_TO through the same Resend setup as every other form; with that
 * (or RESEND_API_KEY / LEAD_EMAIL_FROM) unset it is only logged, so the visitor still sees success.
 * ponytail: set LEAD_EMAIL_TO + RESEND_API_KEY + LEAD_EMAIL_FROM to go live. Add a table (with its migration) when leads must be searchable in the admin.
 */
export async function deliverTalkLead(l: TalkInput): Promise<boolean> {
  const to = teamInbox();
  const text = compose([`Talk to us request on ${SITE.name}`, "", `Name: ${oneLine(l.name)}`, `City: ${oneLine(l.city)}`, `State: ${oneLine(l.state)}`, `Phone: ${oneLine(l.phone)}`, `Email: ${oneLine(l.email)}`, opt("Page", l.source)]);
  // Production must set LEAD_EMAIL_TO, RESEND_API_KEY and LEAD_EMAIL_FROM; without them the lead is only logged (masked) and the visitor still sees success.
  const masked = `${l.name ? l.name[0] + "***" : ""} | ${l.email.replace(/^(.).*(@.*)$/, "$1***$2")} | ${l.phone.replace(/.(?=.{2})/g, "*")} | ${oneLine(l.city)}, ${oneLine(l.state)}`;
  if (!process.env.RESEND_API_KEY || !process.env.LEAD_EMAIL_FROM || !to.length) { console.info("talk-to-us lead (email not configured):", masked); return true; }
  const sent = await sendMail({ to, replyTo: l.email, subject: `Talk to us: ${oneLine(l.name)}`, text });
  if (!sent) console.info("talk-to-us lead (email failed):", masked);
  return sent;
}

/** A new or repeat enquiry. Team only (an enquiry gets no automatic receipt). */
export function notifyNewLead(lead: LeadInput, info: { leadId: string; isNew: boolean; programTitle: string; certificationName: string }, team: string[] = []): Promise<boolean> {
  const label = info.isNew ? "New lead" : "Repeat enquiry";
  return notifySubmission({
    title: label, subject: `${label}: ${oneLine(lead.name)}`, replyTo: lead.email, open: { path: `/admin/leads/${info.leadId}` }, team,
    details: [
      `Name: ${oneLine(lead.name)}`, `Phone: ${oneLine(lead.phone)}`, `Email: ${oneLine(lead.email)}`,
      `Type: ${INTENTS.find((i) => i.value === lead.intent)?.label ?? lead.intent}`,
      `Program: ${info.programTitle || "No preference"}`,
      info.certificationName ? `Certification: ${info.certificationName}` : false,
      opt("Organisation", lead.organization),
      message(lead.message),
    ],
  });
}

export function notifyNewApplication(a: LeadInput, info: { applicationId: string; programTitle: string; batchCode: string; batchDropped?: boolean }, team: string[] = []) {
  return notifySubmission({
    title: "New application", subject: `New application: ${oneLine(a.name)}`, replyTo: a.email, open: { path: `/admin/applications/${info.applicationId}` }, team,
    details: [
      `Name: ${oneLine(a.name)}`, `Phone: ${oneLine(a.phone)}`, `Email: ${oneLine(a.email)}`,
      `Program: ${info.programTitle || "No preference"}`,
      info.batchCode ? `Preferred batch: ${info.batchCode}` : info.batchDropped ? "Preferred batch: requested batch unavailable" : false,
      opt("College or organisation", a.organization), opt("Education", a.education),
      message(a.message),
    ],
    confirmation: {
      to: a.email, subject: `We received your application to ${SITE.name}`,
      body: [
        `Thank you for applying${info.programTitle ? ` to ${info.programTitle}` : ""} at ${SITE.name}. We have your application. Any follow-up uses this email address or the phone number you gave.`,
        "", ...reference("application", info.applicationId),
      ],
    },
  });
}

export function notifyNewInternshipApplication(
  a: { name: string; email: string; phone: string; college: string; education: string; skills: string; linkedin: string; github: string; message: string },
  info: { applicationId: string; internshipTitle: string },
  team: string[] = [],
) {
  return notifySubmission({
    title: "New internship application", subject: `New internship application: ${oneLine(a.name)}`, replyTo: a.email,
    open: { path: `/admin/internship-applications/${info.applicationId}`, note: " (the resume is there)" }, team,
    details: [
      `Internship: ${info.internshipTitle}`, `Name: ${oneLine(a.name)}`, `Phone: ${oneLine(a.phone)}`, `Email: ${oneLine(a.email)}`, `College: ${oneLine(a.college)}`,
      opt("Education", a.education), opt("Skills", a.skills),
      opt("LinkedIn", a.linkedin), opt("GitHub or portfolio", a.github),
      message(a.message),
    ],
    confirmation: {
      to: a.email, subject: `We received your internship application to ${SITE.name}`,
      body: [
        `Thank you for applying for ${info.internshipTitle} at ${SITE.name}. We have your application and resume. Any follow-up uses this email address or the phone number you gave.`,
        "", ...reference("application", info.applicationId),
      ],
    },
  });
}

export function notifyNewEventRegistration(
  r: { name: string; email: string; phone: string; organization: string },
  info: { registrationId: string; eventTitle: string; startsAt: string | null; venue: string },
  team: string[] = [],
) {
  const when = info.startsAt ? new Date(info.startsAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " (India time)" : "";
  return notifySubmission({
    title: "New registration", subject: `New event registration: ${oneLine(r.name)}`, replyTo: r.email, open: { path: "/admin/event-registrations" }, team,
    details: [
      `Event: ${info.eventTitle}`, `Name: ${oneLine(r.name)}`, `Phone: ${oneLine(r.phone)}`, `Email: ${oneLine(r.email)}`,
      opt("College or organisation", r.organization),
    ],
    confirmation: {
      to: r.email, subject: `You are registered: ${info.eventTitle}`,
      body: [
        `You are registered for ${info.eventTitle} at ${SITE.name}.`, when ? `When: ${when}` : false, opt("Where", info.venue),
        "", ...reference("registration", info.registrationId),
      ],
    },
  });
}

const eventWhen = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " (India time)" : "");

/** The digital ticket, sent once when someone presses Attend. Best effort: the seat is already saved. */
export function sendTicketEmail(t: { email: string; name: string; event_title: string; starts_at: string | null; venue: string; ticket_code: string }) {
  return sendMail({
    to: [t.email], subject: `Your ticket: ${t.event_title}`,
    text: compose([
      `Hello ${oneLine(t.name)},`, "", `Your seat for ${t.event_title} is saved.`, "",
      `Ticket: ${t.ticket_code}`, t.starts_at ? `When: ${eventWhen(t.starts_at)}` : false, opt("Where", t.venue),
      "", `Open your ticket: ${SITE.url}/account/tickets/${t.ticket_code}`, "We will email you again before it starts.", "", SITE.name,
    ]),
  });
}

/** A reminder to someone holding a ticket. */
export function sendReminderEmail(kind: "tomorrow" | "today" | "live", t: { email: string; event_title: string; starts_at: string | null; ticket_code: string }) {
  const lead = { tomorrow: `${t.event_title} is tomorrow.`, today: `${t.event_title} is today.`, live: `${t.event_title} is live now.` }[kind];
  return sendMail({
    to: [t.email], subject: lead.replace(/\.$/, ""),
    text: compose([lead, "", t.starts_at ? `When: ${eventWhen(t.starts_at)}` : false, `Open your ticket and the join link: ${SITE.url}/account/tickets/${t.ticket_code}`, "", SITE.name]),
  });
}
