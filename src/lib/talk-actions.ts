"use server";
import { headers } from "next/headers";
import { parseTalk, validateTalk, type TalkErrors } from "@/lib/leads";
import { deliverTalkLead } from "@/lib/notify";
import { clientIp } from "@/lib/request";
import { allow } from "@/lib/submissions/limit";

export type TalkResult = { ok: true } | { ok: false; error?: string; errors?: TalkErrors };

/** The "Talk to us" popup's submit. Server-side validation is the authoritative one; a filled honeypot looks like success and sends nothing. Next checks the request's origin for server actions. */
export async function submitTalk(raw: unknown): Promise<TalkResult> {
  const v = parseTalk(raw);
  if (!v) return { ok: false, error: "Something went wrong. Please try again." };
  if (v.website) return { ok: true };
  const errors = validateTalk(v);
  if (Object.values(errors).some(Boolean)) return { ok: false, errors };
  if (!(await allow(`talk:${clientIp({ headers: await headers() })}`, 5))) return { ok: false, error: "Too many attempts from your connection. Please wait a few minutes and try again." };
  return (await deliverTalkLead(v)) ? { ok: true } : { ok: false, error: "We could not send that just now. Please try again." };
}
