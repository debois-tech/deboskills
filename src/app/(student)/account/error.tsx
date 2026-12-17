"use client";
import { buttonClass } from "@/components/ui";

export default function AccountError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="py-10">
      <h1 className="display text-3xl">This page could not load</h1>
      <p className="mt-3 text-muted">Something went wrong on our side. Your courses and tickets are safe. Try again in a moment.</p>
      <button type="button" onClick={reset} className={`${buttonClass()} mt-6`}>Try again</button>
    </div>
  );
}
