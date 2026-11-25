import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/** Small helpers shared by every admin server action file (kept here so they are written once). */

/** A trimmed, length-capped text field from a form ("" when missing or not text). */
export const str = (fd: FormData, k: string, max = 200) => { const v = fd.get(k); return typeof v === "string" ? v.trim().slice(0, max) : ""; };

/** Public pages are cached; after any content change, refresh them all straight away. */
export const refreshPublic = () => revalidatePath("/", "layout");

/** Redirect back to a list or edit page with a `?saved=1` or `?error=message` notice. */
export const goto = (path: string, kind: "saved" | "deleted" | "error", msg = "1"): never => redirect(`${path}?${kind}=${encodeURIComponent(msg)}`);
