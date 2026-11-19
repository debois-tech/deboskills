import type { Faq, Program } from "./types";

/**
 * DEV-ONLY sample data (SAMPLE_DATA=1). Nothing here is real: names, durations, fees and dates are placeholders so the UI can be
 * reviewed before the database has content. Every record renders a visible "Sample" label, and none of it is ever written to the database.
 */
const base = { isSample: true, status: "published" as const, imagePath: "", seoTitle: "", seoDescription: "" };

export const SAMPLE_PROGRAMS: Program[] = [
  {
    ...base, id: "sample-ai-ml", slug: "sample-ai-ml", title: "Sample: AI and ML", category: "AI and ML",
    summary: "Placeholder program used to review the layout. Not a real offering.",
    overview: "This is sample text for reviewing the program page. The real overview is written by the team in the admin dashboard.",
    duration: "12 weeks", mode: "hybrid", level: "intermediate",
    targetAudience: "Sample audience text.", prerequisites: "Sample prerequisites text.", eligibility: "Sample eligibility text.",
    outcomes: ["Sample outcome one", "Sample outcome two", "Sample outcome three"], tools: ["Python", "Notebooks", "Git"],
    feeText: "Sample fee", feeInclusions: "Sample inclusions text.",
    modules: [
      { title: "Sample module one", topics: ["Sample topic A", "Sample topic B"], tools: ["Python"], deliverable: "Sample deliverable" },
      { title: "Sample module two", topics: ["Sample topic C", "Sample topic D"], tools: ["Git"], deliverable: "Sample deliverable" },
      { title: "Sample module three", topics: ["Sample topic E"], tools: [], deliverable: "" },
    ],
    batches: [{ startDate: "2027-01-12", mode: "hybrid", feeText: "Sample fee", status: "upcoming" }],
    faqs: [{ question: "Sample question about this program?", answer: "Sample answer text.", programId: "sample-ai-ml", isPublished: true }],
  },
  {
    ...base, id: "sample-multi-cloud", slug: "sample-multi-cloud", title: "Sample: Multi-Cloud Engineering", category: "Cloud and DevOps",
    summary: "Placeholder program used to review the layout. Not a real offering.",
    overview: "This is sample text for reviewing the program page. The real overview is written by the team in the admin dashboard.",
    duration: "10 weeks", mode: "online", level: "beginner",
    targetAudience: "Sample audience text.", prerequisites: "", eligibility: "",
    outcomes: ["Sample outcome one", "Sample outcome two"], tools: ["Kubernetes", "Terraform"],
    feeText: "", feeInclusions: "",
    modules: [{ title: "Sample module one", topics: ["Sample topic A"], tools: ["Terraform"], deliverable: "Sample deliverable" }],
    batches: [],
    faqs: [],
  },
];

export const SAMPLE_FAQS: Faq[] = [];
