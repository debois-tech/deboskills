"use client";
import type { ComponentProps } from "react";
import { INTENTS } from "@/content/site";
import { QuerySync, useQueryString } from "./QueryString";
import { LeadForm } from "./LeadForm";

type Props = Pick<ComponentProps<typeof LeadForm>, "programs" | "certifications" | "contactEmail">;

/** The apply form, preselected from ?program=&certification=&intent= in the browser so /apply itself stays cached. The same LeadForm instance stays mounted: it shows the plain learner form until the URL values arrive, and LeadForm applies them only while still untouched. */
export function ApplyForm(props: Props) {
  const sp = new URLSearchParams(useQueryString());
  const certification = sp.get("certification") ?? "";
  const intent = sp.get("intent");
  // A link that names a certification is an enquiry unless it says otherwise.
  const initialIntent = INTENTS.find((i) => i.value === intent)?.value ?? (certification ? "enquiry" : "learner");
  return <><QuerySync /><LeadForm {...props} initialIntent={initialIntent} initialProgram={sp.get("program") ?? ""} initialCertification={certification} /></>;
}
