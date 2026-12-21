import { httpUrl } from "@/lib/url";
import type {
  EventPhase, EventType, SiteEvent,
  Internship, InternshipPhase,
  Batch, BatchStatus, Certification, CertRelationship, DeliveryMode, Faq, Mentor, Module, Program, ProgramCertLink, ProgramRef, ProgramStatus, Provider, SkillLevel, Story, StudentProject,
} from "./types";

/** The nested select used everywhere a full program is read. */
export const PROGRAM_SELECT =
  "*, program_categories(name, slug), program_modules(*), batches(*), faqs(*), program_certifications(relationship, certifications(slug, name, certification_providers(name)))";
/** The nested select used everywhere a full certification is read. */
export const CERTIFICATION_SELECT =
  "*, certification_providers(*), program_categories(name, slug), faqs(*), program_certifications(relationship, programs(slug, title, status))";

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? v : null);
const arr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);
const rows = (v: unknown): Row[] => (Array.isArray(v) ? (v as Row[]) : []);
/** A to-one embed arrives as an object (or null when Row Level Security hides it). */
const one = (v: unknown): Row | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : null);

const toFaqs = (v: unknown, programId: string | null): Faq[] =>
  rows(v).sort((a, b) => Number(a.position) - Number(b.position))
    .map((f) => ({ id: str(f.id), question: str(f.question), answer: str(f.answer), programId, isPublished: f.is_published === true }));

export function rowToBatch(b: Row): Batch {
  return {
    id: str(b.id), code: str(b.code), startDate: b.start_date ? str(b.start_date) : null, endDate: b.end_date ? str(b.end_date) : null,
    schedule: str(b.schedule), timezone: str(b.timezone) || "Asia/Kolkata", mode: (b.mode as DeliveryMode) ?? null, seatsAvailable: num(b.seats_available),
    registrationDeadline: b.registration_deadline ? str(b.registration_deadline) : null, registrationOpen: b.registration_open === true,
    feeOverride: num(b.fee_override), status: b.status as BatchStatus,
  };
}

/** Database row (snake_case, with nested relations) to the Program shape the UI uses. */
export function rowToProgram(r: Row): Program {
  const modules: Module[] = rows(r.program_modules)
    .sort((a, b) => Number(a.position) - Number(b.position))
    .map((m) => ({ title: str(m.title), topics: arr(m.topics), tools: arr(m.tools), deliverable: str(m.deliverable) }));
  const batches: Batch[] = rows(r.batches).sort((a, b) => str(a.start_date).localeCompare(str(b.start_date))).map(rowToBatch);
  const cat = one(r.program_categories);
  const certifications: ProgramCertLink[] = rows(r.program_certifications).flatMap((pc) => {
    const c = one(pc.certifications);
    return c ? [{ slug: str(c.slug), name: str(c.name), providerName: str(one(c.certification_providers)?.name), relationship: pc.relationship as CertRelationship }] : [];
  });
  return {
    id: str(r.id), slug: str(r.slug), title: str(r.title), summary: str(r.summary), overview: str(r.overview),
    category: str(cat?.name), categoryId: str(r.category_id), categorySlug: str(cat?.slug),
    duration: str(r.duration), mode: (r.mode as DeliveryMode) ?? null, level: (r.level as SkillLevel) ?? null,
    targetAudience: str(r.target_audience), prerequisites: str(r.prerequisites), eligibility: str(r.eligibility),
    outcomes: arr(r.outcomes), tools: arr(r.tools), projects: arr(r.projects), methodology: str(r.methodology),
    feeAmount: num(r.fee_amount), discountedFeeAmount: num(r.discounted_fee_amount), installmentText: str(r.installment_text),
    paymentInstructions: str(r.payment_instructions), feeInclusions: str(r.fee_inclusions),
    registrationDeadline: r.registration_deadline ? str(r.registration_deadline) : null, isFeatured: r.is_featured === true,
    tagIds: arr(r.tag_ids), isPaid: r.is_paid !== false, talkToUs: r.talk_to_us === true, venue: str(r.venue), lessonTitles: arr(r.lesson_titles),
    imagePath: str(r.image_path), bannerPath: str(r.banner_path), socialImagePath: str(r.social_image_path),
    status: r.status as ProgramStatus, seoTitle: str(r.seo_title), seoDescription: str(r.seo_description),
    modules, batches, faqs: toFaqs(r.faqs, str(r.id)), certifications,
  };
}

export function rowToProvider(p: Row): Provider {
  return { id: str(p.id), slug: str(p.slug), name: str(p.name), websiteUrl: str(p.website_url), logoPath: str(p.logo_path) };
}

export function rowToCertification(r: Row): Certification {
  const prov = one(r.certification_providers), cat = one(r.program_categories);
  return {
    id: str(r.id), slug: str(r.slug), name: str(r.name), provider: prov ? rowToProvider(prov) : null,
    category: str(cat?.name), categorySlug: str(cat?.slug), categoryId: str(r.category_id),
    summary: str(r.summary), description: str(r.description), skills: arr(r.skills), intendedAudience: str(r.intended_audience), prerequisites: str(r.prerequisites),
    badgePath: str(r.badge_path), bannerPath: str(r.banner_path),
    officialUrl: str(r.official_url), examCode: str(r.exam_code), examDuration: str(r.exam_duration), examFormat: str(r.exam_format),
    officialExamFee: str(r.official_exam_fee), examDomains: arr(r.exam_domains), validity: str(r.validity), docsUrl: str(r.docs_url),
    prepAvailable: r.prep_available === true, examGuidance: r.exam_guidance === true, examFeeIncluded: r.exam_fee_included === true,
    practiceTests: r.practice_tests === true, trainingDetails: str(r.training_details), studyResources: str(r.study_resources),
    isFeatured: r.is_featured === true, status: r.status as ProgramStatus, seoTitle: str(r.seo_title), seoDescription: str(r.seo_description),
    tagIds: arr(r.tag_ids), isPaid: r.is_paid === true, price: num(r.price), talkToUs: r.talk_to_us === true,
    faqs: toFaqs(r.faqs, null),
    programs: rows(r.program_certifications).flatMap((pc) => {
      const p = one(pc.programs);
      return p && p.status === "published" ? [{ slug: str(p.slug), title: str(p.title), relationship: pc.relationship as CertRelationship }] : [];
    }),
  };
}

/** The signed-in person's own profile row (null when there is none) as the profile form uses it. */
export const rowToProfile = (r: Row | null) => ({ phone: str(r?.phone), city: str(r?.city), state: str(r?.state), country: str(r?.country), interestIds: arr(r?.interest_ids) });

/** The nested select used wherever a full internship is read. */
export const INTERNSHIP_SELECT = "*, faqs(*)";

export function rowToInternship(r: Row): Internship {
  return {
    id: str(r.id), slug: str(r.slug), title: str(r.title), summary: str(r.summary), description: str(r.description), domain: str(r.domain), duration: str(r.duration),
    eligibility: str(r.eligibility), mode: (r.mode as DeliveryMode) ?? null, applicationDeadline: r.application_deadline ? str(r.application_deadline) : null,
    responsibilities: arr(r.responsibilities), skills: arr(r.skills), projects: arr(r.projects), outcomes: arr(r.outcomes), structure: str(r.structure),
    applicationProcess: str(r.application_process), phase: r.phase as InternshipPhase, status: r.status as ProgramStatus, isFeatured: r.is_featured === true,
    seoTitle: str(r.seo_title), seoDescription: str(r.seo_description), faqs: toFaqs(r.faqs, null),
  };
}

/** The nested select used wherever a full event is read. */
export const EVENT_SELECT = "*, event_speakers(*), event_resources(*), faqs(*)";

export function rowToEvent(r: Row): SiteEvent {
  const byPos = (a: Row, b: Row) => Number(a.position) - Number(b.position);
  return {
    id: str(r.id), slug: str(r.slug), title: str(r.title), summary: str(r.summary), description: str(r.description), type: r.type as EventType, mode: (r.mode as DeliveryMode) ?? null,
    venue: str(r.venue), startsAt: r.starts_at ? str(r.starts_at) : null, endsAt: r.ends_at ? str(r.ends_at) : null, agenda: arr(r.agenda),
    registrationDeadline: r.registration_deadline ? str(r.registration_deadline) : null, capacity: num(r.capacity), bannerPath: str(r.banner_path), isFeatured: r.is_featured === true,
    phase: r.phase as EventPhase, status: r.status as ProgramStatus, seoTitle: str(r.seo_title), seoDescription: str(r.seo_description),
    tagIds: arr(r.tag_ids), isPaid: r.is_paid === true, price: num(r.price),
    speakers: rows(r.event_speakers).sort(byPos).map((s) => ({ name: str(s.name), designation: str(s.designation), bio: str(s.bio) })),
    resources: rows(r.event_resources).sort(byPos).map((x) => ({ title: str(x.title), url: httpUrl(str(x.url)) ?? "" })).filter((x) => x.url),
    faqs: toFaqs(r.faqs, null),
  };
}

// ---------- mentors, student stories, student projects ----------
export const MENTOR_SELECT = "*, program_mentors(program_id, programs(slug, title))";
export const STORY_SELECT = "*, programs(slug, title), batches(code)";
export const PROJECT_SELECT = "*, programs(slug, title)";

const programRef = (v: unknown) => { const p = one(v); return p && str(p.slug) ? { slug: str(p.slug), title: str(p.title) } : null; };

export function rowToMentor(r: Row): Mentor {
  return {
    id: str(r.id), name: str(r.name), designation: str(r.designation), bio: str(r.bio), expertise: arr(r.expertise), experience: str(r.experience),
    linkedinUrl: httpUrl(str(r.linkedin_url)) ?? "", githubUrl: httpUrl(str(r.github_url)) ?? "", websiteUrl: httpUrl(str(r.website_url)) ?? "", photoPath: str(r.photo_path), isFeatured: r.is_featured === true, status: r.status as ProgramStatus,
    programIds: rows(r.program_mentors).map((l) => str(l.program_id)).filter(Boolean),
    programs: rows(r.program_mentors).map((l) => programRef(l.programs)).filter((p): p is ProgramRef => p !== null).sort((a, b) => a.title.localeCompare(b.title)),
  };
}

export function rowToStory(r: Row): Story {
  return {
    id: str(r.id), studentName: str(r.student_name), photoPath: str(r.photo_path), quote: str(r.quote), videoUrl: httpUrl(str(r.video_url)) ?? "", achievement: str(r.achievement),
    program: programRef(r.programs), batchCode: str(one(r.batches)?.code), isFeatured: r.is_featured === true, status: r.status as ProgramStatus,
    programId: str(r.program_id), batchId: str(r.batch_id),
  };
}

export function rowToProject(r: Row): StudentProject {
  return {
    id: str(r.id), title: str(r.title), team: str(r.team), description: str(r.description), technologies: arr(r.technologies), imagePath: str(r.image_path),
    repoUrl: httpUrl(str(r.repo_url)) ?? "", liveUrl: httpUrl(str(r.live_url)) ?? "", program: programRef(r.programs), isFeatured: r.is_featured === true, status: r.status as ProgramStatus, programId: str(r.program_id),
  };
}
