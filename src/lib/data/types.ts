export const DELIVERY_MODES = ["online", "offline", "hybrid"] as const;
export const SKILL_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export const PROGRAM_STATUSES = ["draft", "published", "archived"] as const;
export const BATCH_STATUSES = ["upcoming", "registration_open", "filling_fast", "full", "ongoing", "completed", "cancelled"] as const;
export const CERT_RELATIONSHIPS = ["preparation", "exam_guidance", "exam_included", "certification_earned", "completion_certificate"] as const;

export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export type SkillLevel = (typeof SKILL_LEVELS)[number];
export type ProgramStatus = (typeof PROGRAM_STATUSES)[number];
export type BatchStatus = (typeof BATCH_STATUSES)[number];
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

export type ProgramOption = { id: string; slug: string; title: string };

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
  faqs: Faq[];
  /** published programs that prepare for it */
  programs: { slug: string; title: string; relationship: CertRelationship }[];
};
