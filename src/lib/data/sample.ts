import type { Faq, Program, Tag } from "./types";

export const SAMPLE_TAGS: Tag[] = ["AI and ML", "Cloud", "Web development", "Data", "Security", "Design"]
  .map((name, i) => ({ id: `00000000-0000-4000-8000-00000000000${i + 1}`, slug: name.toLowerCase().replace(/ /g, "-"), name }));

/**
 * DEV-ONLY sample data (SAMPLE_DATA=1). Nothing here is real: names, durations, fees and dates are placeholders so the UI can be
 * reviewed before the database has content. Every record renders a visible "Sample" label, and none of it is ever written to the database.
 */
const base = {
  isSample: true, status: "published" as const, imagePath: "", bannerPath: "", socialImagePath: "", seoTitle: "", seoDescription: "",
  categoryId: "", projects: [] as string[], methodology: "", installmentText: "", paymentInstructions: "", registrationDeadline: null,
  isFeatured: false, certifications: [] as Program["certifications"], tagIds: [] as string[], venue: "", lessonTitles: [] as string[],
  talkToUs: false,
};

export const SAMPLE_PROGRAMS: Program[] = [
  {
    ...base, isPaid: true, id: "sample-ai-ml", slug: "sample-ai-ml", title: "Sample: AI and ML", category: "AI and ML", categorySlug: "ai-ml", isFeatured: true,
    summary: "Placeholder program used to review the layout. Not a real offering.",
    overview: "This is sample text for reviewing the program page. The real overview is written by the team in the admin dashboard.",
    duration: "12 weeks", mode: "hybrid", level: "intermediate",
    targetAudience: "Sample audience text.", prerequisites: "Sample prerequisites text.", eligibility: "Sample eligibility text.",
    outcomes: ["Sample outcome one", "Sample outcome two", "Sample outcome three"], tools: ["Python", "Notebooks", "Git"],
    projects: ["Sample project one"], methodology: "Sample methodology text.",
    feeAmount: 1000, discountedFeeAmount: 900, feeInclusions: "Sample inclusions text.", installmentText: "Sample instalment text.",
    modules: [
      { title: "Sample module one", topics: ["Sample topic A", "Sample topic B"], tools: ["Python"], deliverable: "Sample deliverable" },
      { title: "Sample module two", topics: ["Sample topic C", "Sample topic D"], tools: ["Git"], deliverable: "Sample deliverable" },
      { title: "Sample module three", topics: ["Sample topic E"], tools: [], deliverable: "" },
    ],
    batches: [{
      id: "sample-batch", code: "SAMPLE-01", startDate: "2027-01-12", endDate: null, schedule: "", timezone: "Asia/Kolkata", mode: "hybrid",
      seatsAvailable: null, registrationDeadline: null, registrationOpen: true, feeOverride: null, status: "registration_open",
    }],
    faqs: [{ question: "Sample question about this program?", answer: "Sample answer text.", programId: "sample-ai-ml", isPublished: true }],
  },
  {
    ...base, isPaid: false, lessonTitles: ["Sample lesson one", "Sample lesson two", "Multi-Cloud Engineering booklet"], id: "sample-multi-cloud", slug: "sample-multi-cloud", title: "Sample: Multi-Cloud Engineering", category: "Cloud and DevOps", categorySlug: "cloud-devops",
    summary: "Placeholder program used to review the layout. Not a real offering.",
    overview: "This is sample text for reviewing the program page. The real overview is written by the team in the admin dashboard.",
    duration: "10 weeks", mode: "online", level: "beginner",
    targetAudience: "Sample audience text.", prerequisites: "", eligibility: "",
    outcomes: ["Sample outcome one", "Sample outcome two"], tools: ["Kubernetes", "Terraform"],
    feeAmount: null, discountedFeeAmount: null, feeInclusions: "",
    modules: [{ title: "Sample module one", topics: ["Sample topic A"], tools: ["Terraform"], deliverable: "Sample deliverable" }],
    batches: [],
    faqs: [],
  },
];

export const SAMPLE_FAQS: Faq[] = [];
