import { parseInternshipApplication, validateInternshipApplication } from "@/lib/internships";
import { notifyNewInternshipApplication } from "@/lib/notify";
import { handleSubmission } from "@/lib/submissions/handle";
import { resumeProblem } from "@/lib/submissions/resume";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public internship application endpoint. Same safety pipeline as every public form, plus a look at the uploaded resume before anything is saved. */
export const POST = (req: Request) =>
  handleSubmission(req, {
    key: "internship",
    formKey: "internship",
    maxPerWindow: Number(process.env.LEAD_RATE_LIMIT) || 8,
    maxBytes: 20_000,
    parse: parseInternshipApplication,
    isBot: (a) => Boolean(a.website),
    validate: validateInternshipApplication,
    check: async (a) => ({ resume: (await resumeProblem(a.resume)) ?? undefined }),
    rpc: "submit_internship_application",
    args: (a) => ({
      p: {
        internship_slug: a.internship, name: a.name, email: a.email, phone: a.phone, college: a.college, education: a.education, skills: a.skills,
        resume_path: a.resume, linkedin_url: a.linkedin, github_url: a.github, message: a.message, source: a.source,
        utm_source: a.utm.source, utm_medium: a.utm.medium, utm_campaign: a.utm.campaign, utm_term: a.utm.term, utm_content: a.utm.content,
      },
    }),
    mapError: (e) => (e.message === "closed" ? { status: 409, code: "closed" } : e.code === "23505" ? { status: 409, code: "already_applied" } : null),
    after: (a, r, form) => notifyNewInternshipApplication(a, { applicationId: String(r.application_id), internshipTitle: String(r.internship_title ?? "") }, form.emails),
    respond: (r) => ({ applicationId: String(r.application_id) }),
  });
