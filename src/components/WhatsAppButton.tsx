"use client";
import { track } from "@/lib/analytics";

/**
 * Floating WhatsApp contact button. The parent passes a ready-made wa.me link (built from env config), so this renders nothing
 * until a number is set. A generic chat glyph is used rather than WhatsApp's trademarked logo.
 */
export function WhatsAppButton({ href }: { href: string }) {
  if (!href) return null;
  return (
    <a
      href={href} target="_blank" rel="noopener noreferrer"
      onClick={() => track("whatsapp_click", { cta_id: "floating" })}
      className="fixed bottom-4 right-4 z-40 inline-flex size-12 items-center justify-center rounded-full bg-glow text-forest shadow-[0_10px_30px_-8px_rgba(74,174,94,0.7)] transition-[transform,background-color] duration-200 hover:-translate-y-px hover:bg-glow-hi sm:bottom-6 sm:right-6 sm:size-14"
    >
      <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4z" /></svg>
      <span className="sr-only">Chat with us on WhatsApp (opens in a new tab)</span>
    </a>
  );
}
