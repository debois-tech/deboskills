"use client";
import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui";
import { readOrder, type OrderLine } from "./order";
import { KIND, darkTile } from "./shared";

const open = { program: ["Start learning", (l: OrderLine) => `/learn/${l.slug}`], event: ["View ticket", () => "/account/events"], certification: ["View", () => "/account/certifications"] } as const;

export function SuccessView() {
  const raw = useSyncExternalStore(() => () => {}, readOrder, () => "[]");
  const lines = useMemo(() => { try { const v: unknown = JSON.parse(raw); return Array.isArray(v) ? (v as OrderLine[]).filter((l) => l?.kind in KIND) : []; } catch { return []; } }, [raw]);
  return (
    <section className="light-surface min-h-[70dvh] py-10 sm:py-16" aria-labelledby="success-title">
      <div className="container-x max-w-2xl">
        <div className={`${darkTile} sm:p-10`}>
          <span aria-hidden className="grid size-14 place-items-center rounded-full bg-brand text-[#0a0a0a]">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          </span>
          <h1 id="success-title" className="display mt-6 text-4xl sm:text-5xl">You are in.</h1>
          <p className="mt-3 text-lg text-muted">{lines.some((l) => l.kind === "event") ? "Everything is in your account, and we are emailing your event ticket." : "Everything is in your account, ready when you are."}</p>
          {lines.length > 0 && (
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {lines.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                  <span className="min-w-0"><span className="block font-semibold">{l.title}</span><span className="text-sm text-muted">{KIND[l.kind].label}</span></span>
                  <Link href={open[l.kind][1](l)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-text underline underline-offset-4">{open[l.kind][0]}<span className="sr-only">: {l.title}</span></Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/account" className={buttonClass()}>Go to My learning</Link>
            <Link href="/programs" className={buttonClass("secondary")}>Keep browsing</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
