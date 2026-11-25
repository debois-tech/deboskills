"use client";
import { useActionState } from "react";
import { saveBatch, type CatalogState } from "@/app/admin/(app)/catalog-actions";
import { BATCH_LABEL, BATCH_STATUSES, DELIVERY_MODES, MODE_LABEL, type Batch } from "@/lib/data/types";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

const modeOptions = [{ value: "", label: "Not set" }, ...DELIVERY_MODES.map((m) => ({ value: m, label: MODE_LABEL[m] }))];

/** Create or edit one batch. Registration (open or closed) is its own switch, separate from the batch status. */
export function BatchForm({ batch, programs, programId }: { batch?: Batch & { isPublished: boolean; programId: string }; programs: { id: string; title: string }[]; programId?: string }) {
  const [state, action, pending] = useActionState<CatalogState, FormData>(saveBatch, undefined);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const b = batch;

  return (
    <form action={action} className="max-w-3xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={b?.id ?? ""} />

      <Group title="Batch">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="programId" className={adminLabel}>Program *</label>
            <select id="programId" name="programId" required defaultValue={b?.programId ?? programId ?? ""} className={adminField} {...f("programId")}>
              <option value="">Choose a program</option>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>{err("programId")}
          </div>
          <div><label htmlFor="code" className={adminLabel}>Batch name or code</label><input id="code" name="code" defaultValue={b?.code} maxLength={40} className={adminField} placeholder="For example, Batch 02" /></div>
          <div><label htmlFor="mode" className={adminLabel}>Format</label>
            <select id="mode" name="mode" defaultValue={b?.mode ?? ""} className={adminField} {...f("mode")}>{modeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{err("mode")}</div>
          <div><label htmlFor="startDate" className={adminLabel}>Start date</label><input id="startDate" name="startDate" type="date" defaultValue={b?.startDate ?? ""} className={adminField} {...f("startDate")} />{err("startDate")}</div>
          <div><label htmlFor="endDate" className={adminLabel}>End date</label><input id="endDate" name="endDate" type="date" defaultValue={b?.endDate ?? ""} className={adminField} {...f("endDate")} />{err("endDate")}</div>
          <div className="sm:col-span-2"><label htmlFor="schedule" className={adminLabel}>Schedule</label><input id="schedule" name="schedule" defaultValue={b?.schedule} maxLength={300} className={adminField} placeholder="For example, Saturdays and Sundays, 10:00 to 13:00" /></div>
          <div><label htmlFor="timezone" className={adminLabel}>Time zone</label><input id="timezone" name="timezone" defaultValue={b?.timezone ?? "Asia/Kolkata"} maxLength={60} className={adminField} {...f("timezone")} /><p className="mt-1 text-sm text-muted">For display only. Dates and deadlines follow India time.</p>{err("timezone")}</div>
          <div><label htmlFor="feeOverride" className={adminLabel}>Fee for this batch (₹)</label><input id="feeOverride" name="feeOverride" inputMode="numeric" defaultValue={b?.feeOverride ?? ""} maxLength={12} className={adminField} {...f("feeOverride")} /><p className="mt-1 text-sm text-muted">Optional. Replaces the program fee for this batch.</p>{err("feeOverride")}</div>
        </div>
      </Group>

      <Group title="Registration" hint="Opening or closing registration does not change the status, and the status does not change registration.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="status" className={adminLabel}>Status</label>
            <select id="status" name="status" defaultValue={b?.status ?? "upcoming"} className={adminField}>{BATCH_STATUSES.map((s) => <option key={s} value={s}>{BATCH_LABEL[s]}</option>)}</select></div>
          <div><label htmlFor="seatsAvailable" className={adminLabel}>Available seats</label><input id="seatsAvailable" name="seatsAvailable" inputMode="numeric" defaultValue={b?.seatsAvailable ?? ""} maxLength={5} className={adminField} {...f("seatsAvailable")} />{err("seatsAvailable")}</div>
          <div><label htmlFor="registrationDeadline" className={adminLabel}>Registration deadline</label><input id="registrationDeadline" name="registrationDeadline" type="date" defaultValue={b?.registrationDeadline ?? ""} className={adminField} {...f("registrationDeadline")} />{err("registrationDeadline")}</div>
          <div className="space-y-1 self-end">
            <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="registrationOpen" defaultChecked={b?.registrationOpen} className="size-5 accent-[var(--brand)]" />Registration is open</label>
            <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isPublished" defaultChecked={b ? b.isPublished : true} className="size-5 accent-[var(--brand)]" />Show on the website</label>
          </div>
        </div>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : b ? "Save changes" : "Create batch"}</button>
      </div>
    </form>
  );
}
