export const DELIVERY_MODES = ["online", "offline", "hybrid"] as const;
export const SKILL_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export const PROGRAM_STATUSES = ["draft", "published", "archived"] as const;
export const BATCH_STATUSES = ["upcoming", "registration_open", "filling_fast", "full", "ongoing", "completed", "cancelled"] as const;
export const INTERNSHIP_PHASES = ["upcoming", "open", "closed", "completed"] as const;
export const EVENT_TYPES = ["workshop", "webinar", "talk", "seminar"] as const;
export const EVENT_PHASES = ["upcoming", "registration_open", "registration_closed", "completed"] as const;
export const REGISTRATION_STATUSES = ["registered", "attended", "cancelled"] as const;
export const CERT_RELATIONSHIPS = ["preparation", "exam_guidance", "exam_included", "certification_earned", "completion_certificate"] as const;

export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export type SkillLevel = (typeof SKILL_LEVELS)[number];
export type ProgramStatus = (typeof PROGRAM_STATUSES)[number];
export type BatchStatus = (typeof BATCH_STATUSES)[number];
export type InternshipPhase = (typeof INTERNSHIP_PHASES)[number];
export const INTERNSHIP_PHASE_LABEL: Record<InternshipPhase, string> = { upcoming: "Upcoming", open: "Applications open", closed: "Applications closed", completed: "Completed" };
export type EventType = (typeof EVENT_TYPES)[number];
export type EventPhase = (typeof EVENT_PHASES)[number];
export const EVENT_TYPE_LABEL: Record<EventType, string> = { workshop: "Workshop", webinar: "Webinar", talk: "Technical talk", seminar: "Seminar" };
export const EVENT_PHASE_LABEL: Record<EventPhase, string> = { upcoming: "Upcoming", registration_open: "Registration open", registration_closed: "Registration closed", completed: "Completed" };
export type CertRelationship = (typeof CERT_RELATIONSHIPS)[number];

export const MODE_LABEL: Record<DeliveryMode, string> = { online: "Online", offline: "In person", hybrid: "Hybrid" };
export const LEVEL_LABEL: Record<SkillLevel, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
export const BATCH_LABEL: Record<BatchStatus, string> = {
  upcoming: "Upcoming", registration_open: "Registration open", filling_fast: "Filling fast", full: "Full",
  ongoing: "Ongoing", completed: "Completed", cancelled: "Cancelled",
};
/** What a program offers around a certification. `completion_certificate` is issued by DeboSkills itself; every other kind concerns a credential issued by its provider. */
export const CERT_RELATIONSHIP_LABEL: Record<CertRelationship, string> = {
  preparation: "Certification preparation", exam_guidance: "Exam guidance", exam_included: "Exam fee included",
  certification_earned: "Credential you can earn", completion_certificate: "DeboSkills completion certificate",
};
/** Today as YYYY-MM-DD in India time (the site's calendar). `now` is injectable so this stays testable. */
export const todayIst = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Could someone still join this batch: the status allows it, seats are not at zero (null = unlimited) and the deadline (inclusive) has not passed. */
export const batchJoinable = (b: Pick<Batch, "status" | "seatsAvailable" | "registrationDeadline">, now = new Date()) =>
  ([ "upcoming", "registration_open", "filling_fast" ] as BatchStatus[]).includes(b.status) && b.seatsAvailable !== 0 && !(b.registrationDeadline && b.registrationDeadline < todayIst(now));

/** A batch people can join right now: registration switched on by the team AND the batch is still joinable. */
export const batchIsOpen = (b: Pick<Batch, "registrationOpen" | "status" | "seatsAvailable" | "registrationDeadline">, now = new Date()) => b.registrationOpen && batchJoinable(b, now);

/** The next batch a learner could join, soonest first (batches arrive sorted by start date). */
export const nextBatch = (batches: Batch[], now = new Date()) => batches.find((b) => batchJoinable(b, now));

export type Tag = { id: string; slug: string; name: string };

export type Module = { title: string; topics: string[]; tools: string[]; deliverable: string };
export type Batch = {
  id: string; code: string; startDate: string | null; endDate: string | null; schedule: string; timezone: string; mode: DeliveryMode | null;
  seatsAvailable: number | null; registrationDeadline: string | null; registrationOpen: boolean; feeOverride: number | null; status: BatchStatus;
};
export type Faq = { id?: string; question: string; answer: string; programId: string | null; isPublished: boolean };

/** A certification as linked from a program (only what a program page needs). */
export type ProgramCertLink = { slug: string; name: string; providerName: string; relationship: CertRelationship };

export type Program = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  overview: string;
  /** name and slug of the admin-managed category, "" when none */
  category: string;
  categoryId: string;
  categorySlug: string;
  duration: string;
  mode: DeliveryMode | null;
  level: SkillLevel | null;
  targetAudience: string;
  prerequisites: string;
  eligibility: string;
  outcomes: string[];
  tools: string[];
  projects: string[];
  methodology: string;
  /** whole rupees, or null when not published */
  feeAmount: number | null;
  discountedFeeAmount: number | null;
  installmentText: string;
  paymentInstructions: string;
  feeInclusions: string;
  registrationDeadline: string | null;
  isFeatured: boolean;
  tagIds: string[];
  /** false = anyone signed in can enroll for free */
  isPaid: boolean;
  /** true = no price; the page shows only "Talk to us" */
  talkToUs: boolean;
  /** where an offline program runs */
  venue: string;
  /** titles of the lessons an enrolled student gets */
  lessonTitles: string[];
  imagePath: string;
  bannerPath: string;
  socialImagePath: string;
  status: ProgramStatus;
  seoTitle: string;
  seoDescription: string;
  modules: Module[];
  batches: Batch[];
  faqs: Faq[];
  certifications: ProgramCertLink[];
  /** true only for fixtures from sample.ts; the UI labels these "Sample" */
  isSample?: boolean;
};

/** A program in the enquiry form's list, with the batches a learner can still choose (label already formatted for display). */
export type ProgramOption = { id: string; slug: string; title: string; batches: { id: string; label: string }[] };

export type Provider = { id: string; slug: string; name: string; websiteUrl: string; logoPath: string };

export type Certification = {
  id: string; slug: string; name: string;
  provider: Provider | null;
  category: string; categorySlug: string; categoryId: string;
  summary: string; description: string; skills: string[]; intendedAudience: string; prerequisites: string;
  badgePath: string; bannerPath: string;
  officialUrl: string; examCode: string; examDuration: string; examFormat: string; officialExamFee: string; examDomains: string[]; validity: string; docsUrl: string;
  prepAvailable: boolean; examGuidance: boolean; examFeeIncluded: boolean; practiceTests: boolean; trainingDetails: string; studyResources: string;
  isFeatured: boolean; status: ProgramStatus; seoTitle: string; seoDescription: string;
  tagIds: string[]; isPaid: boolean; price: number | null; talkToUs: boolean;
  faqs: Faq[];
  /** published programs that prepare for it */
  programs: { slug: string; title: string; relationship: CertRelationship }[];
};

export type Internship = {
  id: string; slug: string; title: string; summary: string; description: string; domain: string; duration: string; eligibility: string; mode: DeliveryMode | null;
  applicationDeadline: string | null; responsibilities: string[]; skills: string[]; projects: string[]; outcomes: string[]; structure: string; applicationProcess: string;
  phase: InternshipPhase; status: ProgramStatus; isFeatured: boolean; seoTitle: string; seoDescription: string; faqs: Faq[];
};

/** Can someone apply right now: the team set it to Open and the deadline (inclusive, India time) has not passed. Mirrors submit_internship_application() in SQL. */
export const internshipIsOpen = (i: Pick<Internship, "phase" | "applicationDeadline">, now = new Date()) =>
  i.phase === "open" && !(i.applicationDeadline && i.applicationDeadline < todayIst(now));

export type EventSpeaker = { name: string; designation: string; bio: string };
export type EventResource = { title: string; url: string };
export type SiteEvent = {
  id: string; slug: string; title: string; summary: string; description: string; type: EventType; mode: DeliveryMode | null; venue: string;
  startsAt: string | null; endsAt: string | null; agenda: string[]; registrationDeadline: string | null; capacity: number | null; bannerPath: string;
  isFeatured: boolean; phase: EventPhase; status: ProgramStatus; seoTitle: string; seoDescription: string;
  tagIds: string[]; isPaid: boolean; price: number | null;
  speakers: EventSpeaker[]; resources: EventResource[]; faqs: Faq[];
  /** registrations that hold a seat (not cancelled); only the admin pages know it */
  taken?: number;
};

/** Can someone register right now: the team opened registration and the deadline (inclusive, India time) has not passed. Seats are checked by the database. */
export const eventAcceptsRegistration = (e: Pick<SiteEvent, "phase" | "registrationDeadline" | "startsAt" | "endsAt">, now = new Date()) =>
  e.phase === "registration_open" && !(e.registrationDeadline && e.registrationDeadline < todayIst(now)) && !eventHasEnded(e, now);

/** The event has happened: its end is in the past, or two hours past its start when no end is set. An event with no dates never ends by itself. */
export function eventHasEnded(e: Pick<SiteEvent, "startsAt" | "endsAt">, now = new Date()): boolean {
  if (e.endsAt) return new Date(e.endsAt) < now;
  return Boolean(e.startsAt) && +new Date(e.startsAt as string) + 2 * 3600_000 < +now;
}

// ---------- mentors, student stories, student projects ----------
/** A program a mentor, story or project is linked to (only published programs are ever visible to the public). */
export type ProgramRef = { slug: string; title: string };
export type Mentor = {
  id: string; name: string; designation: string; bio: string; expertise: string[]; experience: string; linkedinUrl: string; githubUrl: string; websiteUrl: string; photoPath: string;
  isFeatured: boolean; status: ProgramStatus; programs: ProgramRef[];
  /** ids of every linked program (the admin form ticks these) */
  programIds: string[];
};
export type Story = {
  id: string; studentName: string; photoPath: string; quote: string; videoUrl: string; achievement: string;
  program: ProgramRef | null; batchCode: string; isFeatured: boolean; status: ProgramStatus;
  /** raw ids for the admin form ("" when not linked) */
  programId: string; batchId: string;
};
export type StudentProject = {
  id: string; title: string; team: string; description: string; technologies: string[]; imagePath: string; repoUrl: string; liveUrl: string;
  program: ProgramRef | null; isFeatured: boolean; status: ProgramStatus;
  programId: string;
};
