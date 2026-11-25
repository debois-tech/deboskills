import { ABOUT, PRIVACY, TERMS } from "@/content/pages";
import { serializeSections } from "./page-body";

/** What each editable page shows until the team saves its own text. The admin editor starts from this too, so nothing is retyped from scratch. */
export const PAGE_DEFAULTS = {
  about: { title: ABOUT.title, lead: ABOUT.lead, body: ABOUT.story.paragraphs.join("\n\n") },
  "privacy-policy": { title: "Privacy notice.", lead: "What we collect through this website, why, and the choices you have.", body: serializeSections(PRIVACY) },
  terms: { title: "Terms.", lead: "The basics of using this website and enquiring about our programs.", body: serializeSections(TERMS) },
} as const;
