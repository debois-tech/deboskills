"use client";
import { openAncestors } from "./FoldControls";
import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";

type State = { error?: string; errors?: Record<string, string | undefined> } | undefined;

/**
 * Submit handling for every admin form. React 19 empties an uncontrolled form as soon as a `<form action={fn}>` finishes, even when the
 * server answered with an error, which threw away everything the admin had typed. Submitting by hand keeps the fields as they are, and
 * after a failed save the first field with a problem is scrolled into view and focused instead of leaving the page at the top.
 * Use: `<form ref={ref} onSubmit={onSubmit}>`; fields mark themselves with `aria-invalid` when `state.errors` names them.
 */
export function useAdminForm(action: (prev: State, fd: FormData) => Promise<State>) {
  const [state, run, pending] = useActionState<State, FormData>(action, undefined);
  const ref = useRef<HTMLFormElement>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => run(fd));
  }

  useEffect(() => {
    if (!state?.error) return;
    const form = ref.current;
    if (!form) return;
    // The first field marked invalid; else the first field-level message (a repeating-rows editor); else the summary at the top.
    const target = form.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form.querySelectorAll<HTMLElement>('[role="alert"]')[1] ?? form.querySelector<HTMLElement>('[role="alert"]');
    if (!target) return;
    form.querySelectorAll('[aria-invalid="true"]').forEach(openAncestors); // every problem may sit in a folded section, not just the first
    openAncestors(target);
    target.scrollIntoView({ block: "center" });
    // A fieldset (an image picker) is not focusable itself, so focus the first control inside it.
    const focusable = target.matches("input, select, textarea, button") ? target : target.querySelector<HTMLElement>("input, select, textarea");
    focusable?.focus({ preventScroll: true });
  }, [state]);

  return { state, pending, onSubmit, ref };
}
