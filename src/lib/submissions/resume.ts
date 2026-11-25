import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { RESUME_MAX_BYTES, RESUME_PATH } from "@/lib/internships";
import { SAMPLE, supabaseConfigured } from "@/lib/data/mode";
import { rateLimit } from "@/lib/ratelimit";
import { clientIp, sameOrigin } from "@/lib/request";
import { serviceClient } from "./service";

const BUCKET = "resumes";
const fail = (status: number, code: string) => NextResponse.json({ ok: false, code }, { status });

/**
 * Step 1 of a resume upload: hands the browser a short-lived signed URL for ONE new object (uploads/<uuid>.pdf) in the private bucket.
 * The browser sends the PDF straight to storage (so the file never passes through a serverless function, whose body limit is below the
 * resume limit), and the bucket itself enforces PDF-only and the size cap. Same-origin and rate limited like every public form.
 */
export async function createResumeUpload(req: Request): Promise<NextResponse> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  if (!rateLimit(`resume:${clientIp(req)}`, Number(process.env.LEAD_RATE_LIMIT) || 8)) return fail(429, "rate_limited");
  if (SAMPLE || !supabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return fail(503, "not_configured");
  const path = `uploads/${randomUUID()}.pdf`;
  const { data, error } = await serviceClient().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) { console.error("createResumeUpload", error?.message); return fail(502, "delivery_failed"); }
  return NextResponse.json({ ok: true, path, url: data.signedUrl });
}

/** Step 2: before the application is saved, prove the uploaded object exists, is within the size limit and really is a PDF (by its first bytes). Returns an error message or null. */
export async function resumeProblem(path: string): Promise<string | null> {
  if (!RESUME_PATH.test(path)) return "Upload your resume as a PDF.";
  const { data, error } = await serviceClient().storage.from(BUCKET).download(path);
  if (error || !data) return "We could not find your uploaded resume. Upload it again.";
  if (data.size > RESUME_MAX_BYTES) return "The resume is over 4 MB. Upload a smaller PDF.";
  const head = new TextDecoder().decode((await data.slice(0, 5).arrayBuffer()));
  return head === "%PDF-" ? null : "The resume must be a PDF file.";
}
