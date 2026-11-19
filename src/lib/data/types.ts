export const DELIVERY_MODES = ["online", "offline", "hybrid"] as const;
export const SKILL_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export const PROGRAM_STATUSES = ["draft", "published", "archived"] as const;
export const BATCH_STATUSES = ["upcoming", "enrolling", "closed", "completed"] as const;

export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export type SkillLevel = (typeof SKILL_LEVELS)[number];
export type ProgramStatus = (typeof PROGRAM_STATUSES)[number];
export type BatchStatus = (typeof BATCH_STATUSES)[number];

export const MODE_LABEL: Record<DeliveryMode, string> = { online: "Online", offline: "In person", hybrid: "Hybrid" };
export const LEVEL_LABEL: Record<SkillLevel, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
export const BATCH_LABEL: Record<BatchStatus, string> = { upcoming: "Upcoming", enrolling: "Enrolling now", closed: "Enrolment closed", completed: "Completed" };

export type Module = { title: string; topics: string[]; tools: string[]; deliverable: string };
export type Batch = { startDate: string | null; mode: DeliveryMode | null; feeText: string; status: BatchStatus };
export type Faq = { id?: string; question: string; answer: string; programId: string | null; isPublished: boolean };

export type Program = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  overview: string;
  category: string;
  duration: string;
  mode: DeliveryMode | null;
  level: SkillLevel | null;
  targetAudience: string;
  prerequisites: string;
  eligibility: string;
  outcomes: string[];
  tools: string[];
  feeText: string;
  feeInclusions: string;
  imagePath: string;
  status: ProgramStatus;
  seoTitle: string;
  seoDescription: string;
  modules: Module[];
  batches: Batch[];
  faqs: Faq[];
  /** true only for fixtures from sample.ts; the UI labels these "Sample" */
  isSample?: boolean;
};

export type ProgramOption = { id: string; slug: string; title: string };
