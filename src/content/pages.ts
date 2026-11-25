/**
 * Static copy for the public pages. Program facts (names, fees, dates) never live here: they come from the database.
 * Everything below is plain statement of how DeboSkills is positioned in the PRD; the owner should review it before launch.
 */

/** The three stages shown in the hero diagram, bottom step to top step. Matches the brand line "Learn. Build. Become." */
export const PATH_STEPS = ["Learn", "Build", "Become"] as const;

export const HOME = {
  hero: {
    title: "Learn by building real systems.",
    lead: "Practical, project-based technology programs from DeboisTech, built around what you can build and deploy.",
    primary: { label: "Explore programs", href: "/programs" },
  },
  programs: {
    title: "Choose your program.",
    lead: "Every program page lists the curriculum, tools and schedule, so you can decide before you apply.",
    empty: { title: "Programs are being finalised.", body: "Leave your details and we will have them on record." },
  },
  method: {
    title: "How learning works here.",
    steps: [
      { name: "Choose", body: "Pick the program that fits where you are now and where you want to go." },
      { name: "Learn", body: "Work through the curriculum week by week, with the tools each program lists." },
      { name: "Build", body: "Apply each topic in a hands-on project instead of watching from the side." },
      { name: "Show", body: "Finish with work you can explain, demonstrate and add to your portfolio." },
    ],
  },
  why: {
    title: "Why DeboSkills.",
    items: [
      { name: "Practical first", body: "You learn a tool by using it. Hands-on work comes before slides." },
      { name: "Industry-relevant", body: "Programs cover the technology areas DeboisTech works in every day." },
      { name: "Project-based", body: "Each program is organised around things you build, not only topics you read." },
      { name: "Career-oriented", body: "Skills are chosen for the roles you are working toward. We do not promise placements." },
    ],
  },
  faq: { title: "Common questions." },
  cta: {
    title: "Ready to start?",
    lead: "Tell us which program interests you and leave your details.",
    primary: { label: "Apply now", href: "/apply" },
    secondary: { label: "Ask a question", href: "/contact" },
  },
} as const;

/** Shown on the FAQ sections until the team publishes its own site-wide FAQs in the admin. */
export const DEFAULT_FAQS = [
  { question: "How do I apply?", answer: "Use the Apply page. Tell us who you are and which program interests you." },
  { question: "Do I need prior experience?", answer: "It depends on the program. Each program page lists its prerequisites and skill level." },
  { question: "What does a program cost?", answer: "Fees appear on each program page once they are confirmed. If a fee is not listed yet, ask us and we will tell you what has been decided." },
  { question: "Are programs online or in person?", answer: "Each program page shows its delivery mode and its upcoming batches." },
  { question: "Who runs DeboSkills?", answer: "DeboSkills is a training initiative of DeboisTech IT Solutions LLP." },
] as const;

export const ABOUT = {
  title: "About DeboSkills.",
  lead: "DeboSkills is the training initiative of DeboisTech: practical technology learning for students and working professionals.",
  story: {
    title: "Technology, taught by building it.",
    paragraphs: [
      "DeboSkills teaches technology the way it is used: by building. Programs are organised around projects, tools and skills that teams ask for, and each one is described in full before you apply.",
      "DeboSkills is a DeboisTech initiative. DeboisTech is a technology company that builds software, AI and cloud systems, and DeboSkills shares that practical approach with learners.",
    ],
  },
  audiences: {
    title: "Who it is for.",
    items: [
      { name: "College students", body: "Add practical skills and real projects to your degree." },
      { name: "Fresh graduates", body: "Prepare for technical roles with work you can show." },
      { name: "Working professionals", body: "Update your skills or move into a new technology area." },
      { name: "Colleges and teams", body: "Ask about workshops, training and partnerships." },
    ],
  },
  parent: {
    title: "Part of DeboisTech.",
    lead: "DeboisTech builds software, AI and cloud systems. Find out more about the company behind DeboSkills.",
  },
} as const;

export const CONTACT = {
  title: "Contact us.",
  lead: "Ask about a program, a batch, or training for your college or team.",
  noDetails: "Use the form to leave your message.",
} as const;

export const APPLY = {
  title: "Apply.",
  lead: "Tell us a little about yourself. We only ask for what we need to get in touch.",
} as const;

/** Flip to true once DeboisTech has approved the legal text below; the "draft" notice on both pages then disappears. */
export const LEGAL_REVIEWED = false;

export type LegalSection = { heading: string; paragraphs: string[] };

export const PRIVACY: LegalSection[] = [
  { heading: "Who we are", paragraphs: ["DeboSkills is run by DeboisTech IT Solutions LLP (“we”, “us”). This notice explains what we do with the details you give us through this website."] },
  { heading: "What we collect", paragraphs: [
    "When you send an enquiry or application we collect your name, email address, phone number, the program you are interested in, the type of enquiry, and any message or organisation name you choose to add.",
    "We also record the page you came from, any campaign tags in the link you followed, and the time you agreed to be contacted.",
  ] },
  { heading: "Why we collect it", paragraphs: ["To reply to your enquiry, tell you about programs and batches, and manage your application. We do not use your details for anything unrelated to DeboSkills."] },
  { heading: "Where it is kept and who sees it", paragraphs: [
    "Enquiries are stored in our database, hosted with Supabase, and our team is notified by email through Resend. Only team members who handle enquiries can see them.",
  ] },
  { heading: "Analytics", paragraphs: ["Where analytics is switched on, we count page views and button clicks. We do not send names, emails or phone numbers to analytics."] },
  { heading: "How long we keep it", paragraphs: ["We keep enquiry details for as long as needed to respond and manage your application, and we delete them when you ask."] },
  { heading: "Your choices", paragraphs: [
    "You can ask to see, correct or delete the details we hold about you, or withdraw your consent to be contacted, at any time using the contact details on our Contact page.",
    "If you message us on WhatsApp, WhatsApp’s own privacy policy also applies to that conversation.",
  ] },
];

export const TERMS: LegalSection[] = [
  { heading: "Using this website", paragraphs: ["This website describes training programs offered by DeboisTech IT Solutions LLP under the DeboSkills name. You may browse it freely and use the enquiry forms to contact us."] },
  { heading: "Program information", paragraphs: ["We keep program details, fees and dates up to date, but they can change. The details confirmed during admission apply to your enrolment."] },
  { heading: "No guarantee of outcomes", paragraphs: ["What you learn depends on your own effort. We do not guarantee jobs, placements, salaries or any other outcome."] },
  { heading: "Enquiries and applications", paragraphs: ["Sending an enquiry or application does not enrol you in a program or reserve a seat. Enrolment is confirmed by the DeboSkills team."] },
  { heading: "Content", paragraphs: ["The text, design and logos on this website belong to DeboisTech IT Solutions LLP or its licensors. Please do not copy them without permission."] },
  { heading: "Changes", paragraphs: ["We may update these terms. The version on this page is the one that applies when you use the site."] },
];

export const PROGRAMS_PAGE = {
  title: "Programs.",
  lead: "Practical technology programs. Filter by category, technology, level or format, then open one to see its full curriculum, tools and schedule.",
  openLabel: "Only programs with registration open",
  noMatch: { title: "No program matches those filters.", body: "Try removing a filter, or leave your details and tell us what you are looking for." },
  empty: { title: "No programs are published yet.", body: "Leave your details and we will have them on record." },
  why: { title: "Why choose DeboSkills." },
  cta: { title: "Not sure which program fits?", lead: "Tell us where you are now and we will point you to the right one." },
} as const;

/** The issuer wording the Final PRD requires on every certification page: the provider awards the credential, DeboSkills provides training. */
export const CERT_ISSUER_NOTE =
  "DeboSkills provides training and preparation. The certification itself is awarded by its provider to candidates who meet the provider's exam requirements. Training does not automatically grant the certification.";

export const CERTIFICATIONS_PAGE = {
  title: "Certifications.",
  lead: "Prepare for globally recognised technology certifications through structured learning and practical sessions. Each certification is issued by its provider; DeboSkills provides the training.",
  featured: { title: "Featured certifications." },
  all: { title: "All certifications.", providerLabel: "Provider", domainLabel: "Domain" },
  empty: { title: "No certifications are published yet.", body: "Ask us what is planned." },
  noMatch: { title: "No certification matches those filters.", body: "Try removing a filter, or ask us what is planned." },
  programs: { title: "Preparation programs.", lead: "Programs that prepare you for one or more of these certifications." },
  how: {
    title: "How preparation works.",
    steps: [
      { name: "Choose", body: "Pick the certification and the program that prepares for it." },
      { name: "Learn", body: "Work through the program with structured sessions and hands-on practice." },
      { name: "Revise", body: "Use the practice material and revision the program includes." },
      { name: "Register", body: "Book the exam with the provider when you are ready. Check whether the exam fee is included in your program." },
    ],
  },
  cta: { title: "Ready to prepare?", lead: "Ask about a certification to find out about its preparation pathway.", primary: { label: "Ask about a certification", href: "/apply" }, secondary: { label: "Explore programs", href: "/programs" } },
} as const;

export const INTERNSHIPS_PAGE = {
  title: "Internships.",
  lead: "Practical internships with real tasks. Open one to see what you will work on, who can apply and how the process runs.",
  empty: { title: "No internships are published yet.", body: "Ask us what is planned." },
  cta: { title: "Looking for something else?", lead: "Programs teach you the skills; ask us if an internship could follow.", primary: { label: "Explore programs", href: "/programs" }, secondary: { label: "Ask a question", href: "/contact" } },
  closedNote: "Applications for this internship are not open right now.",
} as const;

export const EVENTS_PAGE = {
  title: "Workshops and events.",
  lead: "Workshops, webinars and technical talks. Open one to see the date, the speakers and how to register.",
  upcoming: { title: "Upcoming events." },
  previous: { title: "Previous events." },
  empty: { title: "No events are published yet.", body: "Ask us what is coming." },
  closedNote: "Registration for this event is not open right now.",
  timeNote: "Times are India time (IST).",
  cta: { title: "Want to hear about the next one?", lead: "Tell us your interest and leave your details.", primary: { label: "Ask a question", href: "/contact" }, secondary: { label: "Explore programs", href: "/programs" } },
} as const;

export const STORIES_PAGE = {
  title: "Student stories.",
  lead: "What students say about learning at DeboSkills.",
  empty: { title: "No stories are published yet.", body: "Ask us about the program you are considering." },
  cta: { title: "Ready to start your own?", lead: "Explore the programs and apply when you are ready.", primary: { label: "Explore programs", href: "/programs" }, secondary: { label: "Ask a question", href: "/contact" } },
} as const;

export const PROJECTS_PAGE = {
  title: "Student projects.",
  lead: "Projects built by DeboSkills students. Open the code or the live demo where one is shared.",
  empty: { title: "No projects are published yet.", body: "Ask us what students are building." },
  cta: { title: "Want to build something like this?", lead: "Programs include hands-on projects. Pick one and apply.", primary: { label: "Explore programs", href: "/programs" }, secondary: { label: "Ask a question", href: "/contact" } },
} as const;

export const MENTORS_PAGE = {
  title: "Mentors.",
  lead: "The people who teach and guide the programs.",
  empty: { title: "No mentors are published yet.", body: "Ask us who teaches the program you are considering." },
  cta: { title: "Learn with them.", lead: "Pick a program and send your details.", primary: { label: "Explore programs", href: "/programs" }, secondary: { label: "Ask a question", href: "/contact" } },
} as const;

/**
 * Typed default copy for the homepage sections (the fallback when the homepage CMS has stored nothing for a section). Marketing headings follow
 * the Final PRD's suggested copy; facts never appear here. Steps describe the method in general terms and make no claim about results.
 */
export const HOME_DEFAULTS = {
  hero: {
    title: "Build Skills That Go Beyond the Classroom.",
    lead: "Learn through practical training, real-world projects, expert mentorship and industry-focused programs.",
    primary: { label: "Explore programs", href: "/programs" },
    secondary: { label: "Explore internships", href: "/internships" },
  },
  trust: { title: "DeboSkills in numbers." },
  about: { title: "Built on Engineering. Driven by Learning.", cta: { label: "About DeboSkills", href: "/about" } },
  programs: { title: "Choose your program.", lead: "Every program page lists the curriculum, tools and schedule, so you can decide before you apply." },
  certifications: {
    title: "Prepare for Globally Recognised Certifications.",
    lead: "Build industry-relevant knowledge and prepare for recognised technology certifications through structured learning, practical sessions and certification-focused guidance.",
  },
  why: {
    title: "Why DeboSkills.",
    steps: [
      { name: "Learn", body: "Work through each program's curriculum with the tools it lists." },
      { name: "Practise", body: "Use what you learn in guided exercises before you build on your own." },
      { name: "Build", body: "Apply each topic in a hands-on project instead of watching from the side." },
      { name: "Showcase", body: "Finish with work you can explain, demonstrate and add to your portfolio." },
      { name: "Grow", body: "Keep building on those skills toward the roles you are working for." },
    ],
  },
  internships: { title: "Internship opportunities.", lead: "Practical internships with real tasks. Open one to see who can apply and how the process runs." },
  projects: { title: "Student projects.", lead: "Projects built by DeboSkills students." },
  stories: { title: "Student stories.", lead: "What students say about learning at DeboSkills." },
  mentors: { title: "Learn from our mentors.", lead: "The people who teach and guide the programs." },
  events: { title: "Workshops and events.", lead: "Workshops, webinars and technical talks. Open one to see the date and how to register." },
  faqs: { title: "Common questions." },
  cta: {
    title: "Ready to start?",
    lead: "Tell us which program interests you and leave your details.",
    primary: { label: "Apply now", href: "/apply" },
    secondary: { label: "Ask a question", href: "/contact" },
  },
} as const;
