import type { ReactNode } from "react";

/** Small shared pieces for the admin screens (Operate mode: plain, dense, scannable). Colours are tokens, like the public site. */
export const adminField = "mt-1.5 block min-h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-wash px-3 py-2 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-error";
export const adminLabel = "block text-sm font-semibold";
export const adminButton = "inline-flex min-h-11 items-center justify-center rounded-full bg-glow px-5 py-2 text-[15px] font-semibold text-forest transition-colors hover:bg-glow-hi disabled:opacity-60";
export const adminButtonQuiet = "inline-flex min-h-11 items-center justify-center rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-brand-text hover:bg-wash hover:text-brand-text";

/**
 * The sticky bar at the bottom of an admin form: [back] [save] [next]. Three columns, so Save stays centred and never moves
 * when Back or Next is absent (pass `back` / `next` as <FormBack> / <FormNext>, or leave them out). `note` is a line under the buttons.
 */
export function FormFooter({ children, back, next, note }: { children: ReactNode; back?: ReactNode; next?: ReactNode; note?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 border-t border-line bg-paper px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:rounded-t-[var(--radius)] sm:border sm:border-b-0 sm:px-6">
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
    <header className="mb-6 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="min-w-0 flex-[1_1_20rem]">
        <h1 className="line-clamp-2 break-words text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{title}</h1>
        {lead && <p className="mt-1.5 max-w-2xl break-words text-sm text-muted sm:text-[15px]">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

const card = "rounded-[var(--radius)] border border-line bg-wash/40";

/**
 * A section that folds with native <details>: no JS, keyboard friendly (Enter or Space on the summary), content stays in the page when closed so it is still submitted.
 * `meta` is a short status shown beside the title while folded (a count, a chosen value). `actions` sit at the right of the summary row (outside the summary, so they are
 * not buttons inside a button); reserve room for them from sm up with `summaryClass` (for example "pr-4 sm:pr-36"; below sm they sit under the title). A closed section that holds an invalid field is reopened by DetailsGuard.
 */
export function Collapsible({ title, meta, leading, actions, heading: Tag = "h3", defaultOpen = false, summaryClass = "pr-4", className = card, itemMark, children }: {
  title: ReactNode; meta?: ReactNode; leading?: ReactNode; actions?: ReactNode; heading?: "h2" | "h3"; defaultOpen?: boolean; summaryClass?: string; className?: string; itemMark?: boolean; children: ReactNode;
}) {
  return (
    <div className={`relative ${className}`}>
      <details open={defaultOpen} data-item={itemMark ? "" : undefined}>
        <summary className={`fold-summary flex min-h-12 ${actions ? "max-sm:min-h-24 max-sm:pb-12" : ""} cursor-pointer select-none items-center gap-3 rounded-[var(--radius)] pl-4 ${summaryClass} hover:bg-wash/60`}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="fold-chev size-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
          {leading}
          <Tag className="min-w-0 truncate text-base font-bold">{title}</Tag>
          {meta && <span className="min-w-0 flex-1 truncate text-sm text-muted">{meta}</span>}
        </summary>
        <div className="border-t border-line px-4 py-5 sm:px-5">{children}</div>
      </details>
      {/* After the summary in the DOM, so Tab and screen readers meet the row title first; below sm they sit in a row under it, from sm up at its right. */}
      {actions && <div className="absolute right-1.5 top-0 z-[1] flex h-12 items-center max-sm:top-12">{actions}</div>}
    </div>
  );
}

/** A titled block inside a long admin form: a quiet card. `fold` makes it collapsible (closed unless `open`). */
export function FormGroup({ title, hint, fold, open, children }: { title: string; hint?: string; fold?: boolean; open?: boolean; children: ReactNode }) {
  const body = (
    <>
      {hint && <p className="mb-4 max-w-2xl text-sm text-muted">{hint}</p>}
      <div className="space-y-5">{children}</div>
    </>
  );
  if (fold) return <section><Collapsible heading="h2" title={title} defaultOpen={open}>{body}</Collapsible></section>;
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <h2 className="mb-1 text-base font-bold">{title}</h2>
      <div className={hint ? "" : "mt-4"}>{body}</div>
    </section>
  );
}

/** role="status" for good news, role="alert" for problems. */
export function Notice({ kind, children }: { kind: "ok" | "error"; children: ReactNode }) {
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`mb-6 rounded-[var(--radius)] border px-4 py-3 text-sm font-medium ${kind === "error" ? "border-error bg-[var(--error-bg)] text-error" : "border-brand-text/50 bg-brand-text/10 text-brand-text"}`}>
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
  return <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-[var(--radius)] border border-line bg-wash/40 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-wash/70 [&_thead]:border-b [&_thead]:border-line [&_thead]:bg-wash">{children}</div>;
}
export const th = "whitespace-nowrap px-4 py-2.5 text-left font-mono text-xs font-semibold uppercase tracking-[0.06em] text-muted";
export const td = "px-4 py-3.5 align-top";

export const LEAD_STATUS_LABEL: Record<string, string> = {
  new: "New", contacted: "Contacted", interested: "Interested", counselling_scheduled: "Counselling scheduled",
  application_started: "Application started", enrolled: "Enrolled", not_interested: "Not interested", lost: "Lost",
};
export const APPLICATION_STATUS_LABEL: Record<string, string> = {
  new: "New", contacted: "Contacted", counselling_scheduled: "Counselling scheduled", follow_up_required: "Follow-up required", qualified: "Qualified",
  payment_pending: "Payment pending", enrolled: "Enrolled", rejected: "Rejected", closed: "Closed",
};
export const ENQUIRY_LABEL: Record<string, string> = { learner: "Applying as learner", enquiry: "Program enquiry", institution: "Institution or team", certification: "Certification enquiry" };

export const SOURCE_LABEL: Record<string, string> = { free: "Free", admin: "Given by admin", razorpay: "Razorpay", test: "Test payment" };

export const dateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

/** The "no rows yet" line at the top of an empty admin list. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-[var(--radius)] border border-dashed border-line px-5 py-10 text-center text-muted">{children}</p>;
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
export function DangerZone({ title, button, action, id, children, className = "mt-10" }: {
  title: string; button: string; action: (fd: FormData) => void | Promise<void>; id: string; children: ReactNode; className?: string;
}) {
  return (
    <section aria-labelledby="danger" className={`${className} rounded-[var(--radius)] border border-error/40 p-5 sm:p-6`}>
      <h2 id="danger" className="text-base font-bold text-error">{title}</h2>
      <p className="mt-2 max-w-2xl text-muted">{children}</p>
      <form action={action} className="mt-4">
        <input type="hidden" name="id" value={id} />
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" required className="size-5 accent-[var(--brand)]" />I understand this cannot be undone</label>
        <button type="submit" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-error px-5 py-2 font-semibold text-error hover:bg-[var(--error-bg)]">{button}</button>
      </form>
    </section>
  );
}
