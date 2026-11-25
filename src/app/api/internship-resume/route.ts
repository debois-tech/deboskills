import { createResumeUpload } from "@/lib/submissions/resume";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Step 1 of a resume upload: returns a short-lived signed URL for one new file in the private bucket. */
export const POST = (req: Request) => createResumeUpload(req);
