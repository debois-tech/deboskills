import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function AccountNotFound() {
  return (
    <div className="py-10">
      <h1 className="display text-3xl">That page is not here</h1>
      <p className="mt-3 text-muted">The ticket may have been cancelled, or the event is no longer listed.</p>
      <Link href="/account/events" className={`${buttonClass()} mt-6`}>Your events</Link>
    </div>
  );
}
