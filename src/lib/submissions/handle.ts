import "server-only";
import { NextResponse } from "next/server";
import { SAMPLE, supabaseConfigured } from "@/lib/data/mode";
import { clientIp, sameOrigin } from "@/lib/request";
import type { FormKey } from "@/lib/site-lists";
import { getFormSettings, type FormSettings } from "./form-settings";
import { allow } from "./limit";
import { serviceClient } from "./service";

/** What makes one public form different from another. Everything else (the safety pipeline) is shared. */
export type SubmissionSpec<T> = {
  /** rate-limit bucket, one per form ("lead", "internship", ...) */
  key: string;
  /** which row of form_settings (admin: Forms) switches this form on or off and sets its confirmation text and recipients */
  formKey: FormKey;
  /** submissions allowed per visitor per 10 minutes */
  maxPerWindow: number;
  /** a real submission is far below this; bigger bodies are refused unread */
  maxBytes: number;
  /** untrusted JSON to the typed shape, or null when it is not even the right kind of object */
  parse: (raw: unknown) => T | null;
  /** honeypot: true for a bot. The reply pretends it worked and nothing is stored */
  isBot?: (v: T) => boolean;
  /** field errors by name; empty means valid. The server's answer is the authoritative one */
  validate: (v: T) => Record<string, string | undefined>;
  /** server-only checks that need to look at something (an uploaded file); field errors by name, empty means fine */
  check?: (v: T) => Promise<Record<string, string | undefined>>;
  /** turn a database error into a specific, honest reply (for example 'closed' or 'already applied'); null falls back to a generic failure */
  mapError?: (e: { code?: string; message: string }) => { status: number; code: string } | null;
  /** the database function to call (it runs with the service-role key) and its arguments */
  rpc: string;
  args: (v: T) => Record<string, unknown>;
  /** runs after the row is saved (send the email). Must not throw: a mail failure never undoes the saved record */
  after?: (v: T, result: Record<string, unknown>, form: FormSettings) => Promise<unknown>;
  /** extra fields for the success reply (for example the application reference shown to the applicant) */
  respond?: (result: Record<string, unknown>) => Record<string, unknown>;
};

const fail = (status: number, code: string, extra: object = {}) => NextResponse.json({ ok: false, code, ...extra }, { status });

/**
 * The one door for every public form: same-origin only, rate limited, size capped, honeypot, validated on the server,
 * then saved through a database function with the service-role key. This is the only place that key is used.
 */
export async function handleSubmission<T>(req: Request, spec: SubmissionSpec<T>): Promise<NextResponse> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  if (!(await allow(`${spec.key}:${clientIp(req)}`, spec.maxPerWindow))) return fail(429, "rate_limited");

  // Refuse oversized bodies before reading them.
  if (Number(req.headers.get("content-length") ?? 0) > spec.maxBytes) return fail(413, "invalid");
  const text = await req.text();
  if (text.length > spec.maxBytes) return fail(413, "invalid");
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return fail(400, "invalid"); }
  const value = spec.parse(raw);
  if (!value) return fail(400, "invalid");

  if (spec.isBot?.(value)) return NextResponse.json({ ok: true });

  const errors = spec.validate(value);
  if (Object.values(errors).some(Boolean)) return fail(400, "invalid", { errors });

  // Without a connected database the server-only checks have nothing to look at, and the save itself answers 503.
  const live = !SAMPLE && supabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  // The team can switch a form off in /admin/forms. It then answers like a closed form, before anything else is looked at or saved.
  const form = live ? await getFormSettings(spec.formKey) : null;
  if (form && !form.enabled) return fail(403, "form_closed");
  if (spec.check && live) {
    const problems = await spec.check(value);
    if (Object.values(problems).some(Boolean)) return fail(400, "invalid", { errors: problems });
  }

  if (!live) return fail(503, "not_configured");

  const { data, error } = await serviceClient().rpc(spec.rpc, spec.args(value));
  if (error) {
    const mapped = spec.mapError?.(error);
    if (mapped) return fail(mapped.status, mapped.code);
  }
  if (error || !data) { console.error(spec.rpc, error?.message); return fail(502, "delivery_failed"); }

  // The record is saved; whatever follows (the email) must never turn that into an error for the visitor.
  try { await spec.after?.(value, data as Record<string, unknown>, form ?? { enabled: true, confirmation: "", emails: [] }); } catch (e) { console.error(`${spec.rpc} after`, e instanceof Error ? e.message : e); }
  return NextResponse.json({ ok: true, ...spec.respond?.(data as Record<string, unknown>), ...(form?.confirmation ? { confirmation: form.confirmation } : {}) });
}
