"use client";
import { useAdminForm } from "./useAdminForm";
import { saveEvent } from "@/app/admin/(app)/events/actions";
import { DELIVERY_MODES, EVENT_PHASES, EVENT_PHASE_LABEL, EVENT_TYPES, EVENT_TYPE_LABEL, MODE_LABEL, PROGRAM_STATUSES, type SiteEvent } from "@/lib/data/types";
import { toLocalInput } from "@/lib/format";
import { ImagePicker } from "./ImagePicker";
import { RowsEditor } from "./RowsEditor";
import { CostFields, TagsField } from "./StudentFields";
import type { Tag } from "@/lib/data/types";
import { FormGroup as Group, adminButton, adminField, adminLabel } from "./ui";

const modeOptions = [{ value: "", label: "Not set" }, ...DELIVERY_MODES.map((m) => ({ value: m, label: MODE_LABEL[m] }))];

/** Create or edit an event. Times are India time. */
export function EventForm({ event: ev, media, tags, joinUrl = "" }: { event?: SiteEvent; media: { path: string; alt: string }[]; tags: Tag[]; joinUrl?: string }) {
  const { state, pending, onSubmit, ref } = useAdminForm(saveEvent);
  const e = state?.errors ?? {};
  const f = (k: string) => ({ "aria-invalid": e[k] ? true : undefined, "aria-describedby": e[k] ? `${k}-err` : undefined } as const);
  const err = (k: string) => e[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-medium text-error">{e[k]}</p> : null;
  const area = (id: string, label: string, value: string | undefined, rows: number, hint?: string) => (
    <div className="sm:col-span-2"><label htmlFor={id} className={adminLabel}>{label}</label><textarea id={id} name={id} rows={rows} defaultValue={value} className={adminField} />{hint && <p className="mt-1 text-sm text-muted">{hint}</p>}</div>
  );

  return (
    <form ref={ref} onSubmit={onSubmit} className="max-w-4xl space-y-10">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <input type="hidden" name="id" value={ev?.id ?? ""} />

      <Group title="Basics">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label htmlFor="title" className={adminLabel}>Title *</label><input id="title" name="title" defaultValue={ev?.title} required maxLength={120} className={adminField} {...f("title")} />{err("title")}</div>
          <div><label htmlFor="slug" className={adminLabel}>Web address</label><input id="slug" name="slug" defaultValue={ev?.slug} maxLength={120} className={adminField} {...f("slug")} /><p className="mt-1 text-sm text-muted">Appears as /events/your-address. Leave blank to make it from the title.</p>{err("slug")}</div>
          <div><label htmlFor="type" className={adminLabel}>Type</label><select id="type" name="type" defaultValue={ev?.type ?? "workshop"} className={adminField}>{EVENT_TYPES.map((t) => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}</select></div>
          <div><label htmlFor="mode" className={adminLabel}>Mode</label><select id="mode" name="mode" defaultValue={ev?.mode ?? ""} className={adminField} {...f("mode")}>{modeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{err("mode")}</div>
          <div><label htmlFor="venue" className={adminLabel}>Venue or meeting details</label><input id="venue" name="venue" defaultValue={ev?.venue} maxLength={600} className={adminField} /><p className="mt-1 text-sm text-muted">Shown on the page and in the ticket email. Put a private join link in Join link instead.</p></div>
          <div><label htmlFor="startsAt" className={adminLabel}>Starts (India time)</label><input id="startsAt" name="startsAt" type="datetime-local" defaultValue={toLocalInput(ev?.startsAt ?? null)} className={adminField} {...f("startsAt")} />{err("startsAt")}</div>
          <div><label htmlFor="endsAt" className={adminLabel}>Ends (India time)</label><input id="endsAt" name="endsAt" type="datetime-local" defaultValue={toLocalInput(ev?.endsAt ?? null)} className={adminField} {...f("endsAt")} />{err("endsAt")}</div>
          {area("summary", "Short description", ev?.summary, 2, "One or two sentences, shown on cards.")}
          {area("description", "Description", ev?.description, 6, "Plain text. Blank line between paragraphs.")}
          {area("agenda", "Agenda", ev?.agenda.join("\n"), 4, "One item per line.")}
        </div>
      </Group>

      <Group title="Price" hint="Events are free unless you tick this.">
        <CostFields paid={ev?.isPaid} price={ev?.price} error={e.price} />
      </Group>

      <Group title="Join link" hint="Zoom, Meet or YouTube Live. Only people holding a ticket for this event can see it.">
        <div><label htmlFor="joinUrl" className={adminLabel}>Join link</label><input id="joinUrl" name="joinUrl" defaultValue={joinUrl} maxLength={500} placeholder="https://" className={adminField} {...f("joinUrl")} />{err("joinUrl")}</div>
      </Group>

      <Group title="Tags" hint="Students who picked one of these interests see this event first.">
        <TagsField tags={tags} selected={ev?.tagIds ?? []} />
      </Group>

      <Group title="Speakers">
        <RowsEditor name="speakers" itemLabel="Speaker" error={e.speakers}
          initial={(ev?.speakers ?? []).map((s) => ({ name: s.name, designation: s.designation, bio: s.bio }))}
          fields={[{ key: "name", label: "Name", kind: "text" }, { key: "designation", label: "Designation", kind: "text" }, { key: "bio", label: "Short biography", kind: "textarea" }]} />
      </Group>

      <Group title="Recordings and resources" hint="Links only (a recording, a slide deck). Add them after the event.">
        <RowsEditor name="resources" itemLabel="Resource" error={e.resources}
          initial={(ev?.resources ?? []).map((r) => ({ title: r.title, url: r.url }))}
          fields={[{ key: "title", label: "Title", kind: "text" }, { key: "url", label: "Web address (https://)", kind: "text" }]} />
      </Group>

      <Group title="Questions about this event">
        <RowsEditor name="faqs" itemLabel="Question" error={e.faqs}
          initial={(ev?.faqs ?? []).map((q) => ({ question: q.question, answer: q.answer, isPublished: q.isPublished }))}
          fields={[{ key: "question", label: "Question", kind: "text" }, { key: "answer", label: "Answer", kind: "textarea" }, { key: "isPublished", label: "Show on the website", kind: "checkbox" }]} />
      </Group>

      <Group title="Banner" hint="Pick from the media library.">
        <ImagePicker name="banner" legend="Event banner" value={ev?.bannerPath ?? ""} media={media} error={e.banner} />
      </Group>

      <Group title="Search engines" hint="Optional. Leave empty to use the title and short description.">
        <div className="grid gap-5">
          <div><label htmlFor="seoTitle" className={adminLabel}>Page title</label><input id="seoTitle" name="seoTitle" defaultValue={ev?.seoTitle} maxLength={70} className={adminField} /></div>
          <div><label htmlFor="seoDescription" className={adminLabel}>Page description</label><textarea id="seoDescription" name="seoDescription" rows={2} defaultValue={ev?.seoDescription} maxLength={170} className={adminField} /></div>
        </div>
      </Group>

      <Group title="Publishing and registration" hint="Publishing decides whether the page is on the website. People can register only while the state is Registration open, before the deadline, and while seats remain.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="status" className={adminLabel}>Status</label><select id="status" name="status" defaultValue={ev?.status ?? "draft"} className={adminField}>{PROGRAM_STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></div>
          <div><label htmlFor="phase" className={adminLabel}>State</label><select id="phase" name="phase" defaultValue={ev?.phase ?? "registration_open"} className={adminField}>{EVENT_PHASES.map((p) => <option key={p} value={p}>{EVENT_PHASE_LABEL[p]}</option>)}</select></div>
          <div><label htmlFor="registrationDeadline" className={adminLabel}>Registration deadline</label><input id="registrationDeadline" name="registrationDeadline" type="date" defaultValue={ev?.registrationDeadline ?? ""} className={adminField} {...f("registrationDeadline")} />{err("registrationDeadline")}</div>
          <div><label htmlFor="capacity" className={adminLabel}>Capacity</label><input id="capacity" name="capacity" inputMode="numeric" defaultValue={ev?.capacity ?? ""} maxLength={7} className={adminField} {...f("capacity")} /><p className="mt-1 text-sm text-muted">Leave empty for no limit. A full event stops taking registrations.</p>{err("capacity")}</div>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="isFeatured" defaultChecked={ev?.isFeatured} className="size-5 accent-[var(--brand)]" />Featured event</label>
      </Group>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper/95 px-5 py-4 sm:-mx-8 sm:px-8">
        <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : ev ? "Save changes" : "Create event"}</button>
      </div>
    </form>
  );
}
