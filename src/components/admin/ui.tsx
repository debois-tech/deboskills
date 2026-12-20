import type { ReactNode } from "react";

/** Small shared pieces for the admin screens (Operate mode: plain, dense, scannable). Colours are tokens, like the public site. */
export const adminField = "mt-1 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-error";
export const adminLabel = "block text-sm font-semibold";
export const adminButton = "inline-flex min-h-11 items-center justify-center rounded-full bg-glow px-5 py-2 text-[15px] font-semibold text-forest transition-colors hover:bg-glow-hi disabled:opacity-60";
export const adminButtonQuiet = "inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong px-5 py-2 text-[15px] font-semibold text-ink transition-colors hover:border-brand-text hover:text-brand-text";

/**
 * The sticky bar at the bottom of an admin form: [back] [save] [next]. Three columns, so Save stays centred and never moves
 * when Back or Next is absent (pass `back` / `next` as <FormBack> / <FormNext>, or leave them out). `note` is a line under the buttons.
 */
export function FormFooter({ children, back, next, note }: { children: ReactNode; back?: ReactNode; next?: ReactNode; note?: ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-8 sm:px-8">
      <div className="mx-auto grid max-w-sm grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex justify-end">{back}</div>
        {children}
        <div className="flex justify-start">{next}</div>
      </div>
      {note && <p className="mt-2 text-center text-sm text-muted">{note}</p>}
    </div>
  );
}

const arrow = { "aria-hidden": true, width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const circleButton = "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-colors hover:border-brand-text hover:text-brand-text";

/** Round icon-only "Back" button for a multi-step form footer. */
export function FormBack({ onClick }: { onClick: () => void }) {
  return <button type="button" aria-label="Back" onClick={onClick} className={circleButton}><svg {...arrow}><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>;
}

/** Round icon-only "Next" button for a multi-step form footer. */
export function FormNext({ onClick }: { onClick: () => void }) {
  return <button type="button" aria-label="Next" onClick={onClick} className={circleButton}><svg {...arrow}><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>;
}

/** The green "Save" pill that submits the form. `label` is the accessible name (it must start with "Save"); the visible text is just Save. */
export function SaveButton({ pending, label = "Save changes" }: { pending: boolean; label?: string }) {
  return <button type="submit" disabled={pending} aria-label={pending ? undefined : label} className={`${adminButton} min-w-24`}>{pending ? "Saving…" : "Save"}</button>;
}

export function AdminTitle({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-3xl sm:text-5xl">{title}</h1>
        {lead && <p className="mt-2 max-w-2xl text-muted">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

/** A titled block inside a long admin form. */
export function FormGroup({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t-2 border-ink pt-6">
      {action ? <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-extrabold">{title}</h2>{action}</div> : <h2 className="text-xl font-extrabold">{title}</h2>}
      {hint && <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/** role="status" for good news, role="alert" for problems. */
export function Notice({ kind, children }: { kind: "ok" | "error"; children: ReactNode }) {
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`mb-6 rounded-[var(--radius)] border px-4 py-3 text-[15px] font-medium ${kind === "error" ? "border-error bg-[var(--error-bg)] text-error" : "border-brand-text text-brand-text"}`}>
      {children}
    </p>
  );
}

/** Status shown as text plus a shape, never colour alone. */
export function Pill({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "good" | "warn" }) {
  const cls = tone === "good" ? "border-brand-text text-brand-text" : tone === "warn" ? "border-line-strong text-ink" : "border-line text-muted";
  return <span className={`inline-flex min-h-6 items-center rounded-full border px-2.5 font-mono text-xs font-semibold ${cls}`}>{children}</span>;
}

/** Wide tables scroll inside their own labelled region, so the page itself never scrolls sideways. */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-[var(--radius)] border border-line">{children}</div>;
}
export const th = "px-4 py-3 text-left font-mono text-xs font-semibold uppercase tracking-[0.06em] text-muted";
export const td = "px-4 py-3 align-top";

export const LEAD_STATUS_LABEL: Record<string, string> = {
  new: "New", contacted: "Contacted", interested: "Interested", counselling_scheduled: "Counselling scheduled",
  application_started: "Application started", enrolled: "Enrolled", not_interested: "Not interested", lost: "Lost",
};
export const APPLICATION_STATUS_LABEL: Record<string, string> = {
  new: "New", contacted: "Contacted", counselling_scheduled: "Counselling scheduled", follow_up_required: "Follow-up required", qualified: "Qualified",
  payment_pending: "Payment pending", enrolled: "Enrolled", rejected: "Rejected", closed: "Closed",
};
export const ENQUIRY_LABEL: Record<string, string> = { learner: "Applying as learner", enquiry: "Program enquiry", institution: "Institution or team", certification: "Certification enquiry" };

export const dateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

/** The "no rows yet" line at the top of an empty admin list. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="max-w-xl border-t-2 border-ink pt-6 text-lg text-muted">{children}</p>;
}

/** Publish or Unpublish button for a list row. `action` is a server action that reads `id` and `status`; `label` names the row for screen readers. */
export function StatusToggle({ action, id, published, label }: { action: (fd: FormData) => void | Promise<void>; id: string; published: boolean; label?: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={published ? "draft" : "published"} />
      <button type="submit" className={adminButtonQuiet}>{published ? "Unpublish" : "Publish"}{label && <span className="sr-only"> {label}</span>}</button>
    </form>
  );
}

/** The red "Delete this ..." block at the bottom of an edit page: an explanation, an "I understand" tick and the button. */
export function DangerZone({ title, button, action, id, children, className = "mt-14 max-w-4xl" }: {
  title: string; button: string; action: (fd: FormData) => void | Promise<void>; id: string; children: ReactNode; className?: string;
}) {
  return (
    <section aria-labelledby="danger" className={`${className} border-t-2 border-error pt-6`}>
      <h2 id="danger" className="text-xl font-extrabold text-error">{title}</h2>
      <p className="mt-2 max-w-2xl text-muted">{children}</p>
      <form action={action} className="mt-4">
        <input type="hidden" name="id" value={id} />
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
        <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">{button}</button>
      </form>
    </section>
  );
}
