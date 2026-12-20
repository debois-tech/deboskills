"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useMe } from "@/components/bento/useMe";
import { TALK_EVENT } from "@/lib/talk";

const TalkDialog = dynamic(() => import("./TalkDialog"), { ssr: false }); // the form code loads only when it is about to show

const DAY = 86_400_000;
const FIRST_DELAY_MS = [25_000, 40_000] as const; // ponytail: first look after 25-40s on the site, never on first paint
const RETRY_MS = 10_000; // busy (another dialog open, typing, tab hidden): look again soon
const SNOOZE_DISMISSED_MS = 3 * DAY; // closed without sending: stay away 3 days
const SNOOZE_SENT_MS = 30 * DAY; // sent: stay away 30 days
const SKIP = ["/learn", "/contact", "/apply", "/internships", "/checkout"]; // lessons, and pages that already are a form (auth and admin have their own layouts)
const UNTIL_KEY = "debo-talk-until"; // localStorage: no auto-popup before this time
const SEEN_KEY = "debo-talk-seen"; // sessionStorage: once per visit

const read = (store: "localStorage" | "sessionStorage", key: string) => { try { return window[store].getItem(key); } catch { return null; } };
const write = (store: "localStorage" | "sessionStorage", key: string, value: string) => { try { window[store].setItem(key, value); } catch { /* storage blocked: the popup may come back sooner, nothing breaks */ } };
const snoozed = () => Number(read("localStorage", UNTIL_KEY)) > Date.now();

/** Something else has the visitor's attention: another dialog or popover, a field being typed in, or a hidden tab. */
function busy() {
  const a = document.activeElement;
  let other = false;
  try { other = Boolean(document.querySelector("dialog[open], :popover-open")); } catch { other = Boolean(document.querySelector("dialog[open]")); }
  return document.hidden || other || (a instanceof HTMLElement && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)));
}

/** The "Talk to us" lead popup: shows itself now and then on public pages, and opens on demand from any "Talk to us" button. */
export function TalkPopup() {
  const path = usePathname();
  const signedIn = useMe()?.signedIn === true;
  const [open, setOpen] = useState(false);
  const skip = signedIn || SKIP.some((p) => path === p || path.startsWith(`${p}/`));

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(TALK_EVENT, show);
    return () => window.removeEventListener(TALK_EVENT, show);
  }, []);

  useEffect(() => {
    if (skip || open || snoozed() || read("sessionStorage", SEEN_KEY)) return;
    const [lo, hi] = FIRST_DELAY_MS;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (busy()) { timer = setTimeout(tick, RETRY_MS); return; }
      write("sessionStorage", SEEN_KEY, "1");
      setOpen(true);
    };
    timer = setTimeout(tick, lo + Math.random() * (hi - lo));
    return () => clearTimeout(timer);
  }, [skip, open]);

  if (!open) return null;
  return <TalkDialog onClose={(sent) => { write("localStorage", UNTIL_KEY, String(Date.now() + (sent ? SNOOZE_SENT_MS : SNOOZE_DISMISSED_MS))); setOpen(false); }} />;
}
