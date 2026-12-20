"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useSyncExternalStore } from "react";

/**
 * The query string for pages that must stay prerendered and cached for everyone. useSearchParams() would make Next client-render
 * (and throw away the server HTML of) everything inside its <Suspense> boundary, so only this empty <QuerySync/> uses it; the
 * components that need the query read it with useQueryString() instead. Server and hydration see "" (the default HTML), then the
 * real query arrives in one synchronous re-render before paint.
 */
let synced: string | null = null; // the router's view of the URL, set while <QuerySync/> is mounted
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };

function Sync() {
  const q = useSearchParams().toString(); // changes on Link / router.push navigations too
  useLayoutEffect(() => { synced = q; listeners.forEach((cb) => cb()); }, [q]);
  useLayoutEffect(() => () => { synced = null; }, []);
  return null;
}

/** Render once on any page that calls useQueryString(). */
export const QuerySync = () => <Suspense fallback={null}><Sync /></Suspense>;

export const useQueryString = () =>
  useSyncExternalStore(subscribe, () => synced ?? window.location.search.replace(/^\?/, ""), () => "");
