"use client";
import { useActionState } from "react";
import { saveGlobalFaqs, type FormState } from "@/app/admin/(app)/actions";
import { RowsEditor } from "./RowsEditor";
import { adminButton } from "./ui";

/** Site-wide FAQs (shown on the home page and the FAQ page). Program-specific FAQs are edited on the program itself. */
export function FaqForm({ initial }: { initial: { question: string; answer: string; isPublished: boolean }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveGlobalFaqs, undefined);
  return (
    <form action={action} className="max-w-3xl space-y-6">
      {state?.error && <p role="alert" className="rounded-[var(--radius)] border-2 border-error bg-[var(--error-bg)] p-4 font-medium text-error">{state.error}</p>}
      <RowsEditor name="faqs" itemLabel="Question" initial={initial} error={state?.errors?.faqs}
        fields={[
          { key: "question", label: "Question", kind: "text" },
          { key: "answer", label: "Answer", kind: "textarea" },
          { key: "isPublished", label: "Show on the website", kind: "checkbox" },
        ]} />
      <button type="submit" disabled={pending} className={adminButton}>{pending ? "Saving…" : "Save FAQs"}</button>
    </form>
  );
}
