"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Me } from "@/lib/student/me";

let cache: { key: string; at: number; promise: Promise<Me> } | null = null;

/**
 * Who is looking at the page, fetched in the browser so the public pages themselves stay cached for everyone. Null until the answer arrives.
 * One request per path, shared by the header and whatever else on the page asks.
 */
export function useMe(): Me | null {
  const path = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    // Shared by everything that mounts together, but never older than a moment: logging in or out happens between visits to the same path.
    if (cache?.key !== path || Date.now() - cache.at > 3000) {
      cache = { key: path, at: Date.now(), promise: fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<Me>) : { signedIn: false as const })).catch(() => ({ signedIn: false as const })) };
    }
    let live = true;
    void cache.promise.then((v) => { if (live) setMe(v); });
    return () => { live = false; };
  }, [path]);
  return me;
}
