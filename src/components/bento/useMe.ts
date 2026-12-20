"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Me } from "@/lib/student/me";

const TTL = 60_000;
let cache: { at: number; promise: Promise<Me> } | null = null;

/** Forget who we last saw. Call right before anything that changes the answer: logging in or out, enrolling, taking a seat, saving interests. */
export const resetMe = () => { cache = null; };
// Logging in or out in another tab or window shows up as soon as this one is looked at again.
if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (!document.hidden) resetMe(); });
  window.addEventListener("focus", resetMe);
}

/**
 * Who is looking at the page, fetched in the browser so the public pages themselves stay cached for everyone. Null until the answer arrives.
 * One request per minute for the whole session (not per page), shared by the header and whatever else asks. A failed lookup is never kept.
 */
export function useMe(): Me | null {
  const path = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (!cache || Date.now() - cache.at > TTL) {
      const promise: Promise<Me> = fetch("/api/me", { cache: "no-store" })
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Me>; })
        .catch(() => { if (cache?.promise === promise) cache = null; return { signedIn: false as const }; });
      cache = { at: Date.now(), promise };
    }
    let live = true;
    void cache.promise.then((v) => { if (live) setMe(v); });
    return () => { live = false; };
  }, [path]);
  return me;
}
