"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { buttonClass } from "@/components/ui";
import { tileClass } from "./Tiles";

const METHODS = ["UPI", "Card", "Netbanking", "Wallet"];
type State = "idle" | "soon" | "failure";

/**
 * The Razorpay step. `pay` is set in test mode: it gives access server-side and returns "" (the caller moves on to the confirmation page)
 * or an error to show. To wire Razorpay: create an order in a server action, open Razorpay Checkout in place of this dialog,
 * verify the signature server-side and grant there. The browser never decides that.
 */
export function PayPanel({ price, name, email, back, preview, pay }: { price: string; name: string; email: string; back: string; preview?: "failure"; pay?: () => Promise<string> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    if (!pay) { dialog.current?.close(); return setState("soon"); }
    setBusy(true);
    const problem = await pay();
    if (!problem) return;
    setBusy(false);
    setError(problem);
    dialog.current?.close();
    setState("failure");
  };
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>(preview ?? "idle");
  const [method, setMethod] = useState(METHODS[0]);
  const card = `${tileClass} flex flex-col justify-center p-6 sm:p-8`;
  const talk = <Link href="/contact" className={buttonClass("secondary")}>Talk to us</Link>;

  if (state !== "idle") {
    const copy = {
      soon: ["Online payments open soon", "You have not been charged, and your cart is saved. Talk to us and we will help you enroll today."],
      failure: ["Payment did not go through", `You have not been enrolled. ${error || "Try again, or talk to us if it keeps failing."}`],
    }[state];
    return (
      <div className={card} role="status">
        <h2 className="display text-3xl sm:text-4xl">{copy[0]}</h2>
        <p className="mt-3 text-lg text-muted">{copy[1]}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {state === "failure" && <button type="button" className={buttonClass()} onClick={() => setState("idle")}>Try again</button>}{talk}<Link href={back} className={buttonClass("secondary")}>Back to cart</Link>
        </div>
      </div>
    );
  }
  return (
    <div className={card}>
      <h2 className="display text-3xl">Your details</h2>
      <dl className="mt-6 space-y-4">
        <div><dt className="text-sm text-muted">Name</dt><dd className="font-semibold">{name || "Not added"}</dd></div>
        <div><dt className="text-sm text-muted">Receipt goes to</dt><dd className="break-words font-semibold">{email}</dd></div>
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className={buttonClass()} onClick={() => dialog.current?.showModal()}>Pay with Razorpay</button>
        <Link href={back} className={buttonClass("secondary")}>Back</Link>
      </div>
      <dialog ref={dialog} aria-labelledby="pay-title" className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-[var(--radius-lg)] bg-white p-6 text-[#0a0a0a] backdrop:bg-black/70">
        <h3 id="pay-title" className="display text-2xl">Razorpay</h3>
        <p className="mt-1 text-sm text-[#525252]">{pay ? "Test mode. No money is taken, and you get access right away." : "Preview. No payment is taken."}</p>
        <fieldset className="mt-5 space-y-2">
          <legend className="mb-2 text-sm font-semibold">Pay using</legend>
          {METHODS.map((m) => (
            <label key={m} className="flex min-h-12 items-center gap-3 rounded-[var(--radius)] border border-[#d4d4d4] px-4 font-semibold has-checked:border-[#1f7a3a] has-checked:bg-[#eef8f0]">
              <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="size-5 accent-[#1f7a3a]" />{m}
            </label>
          ))}
        </fieldset>
        <div className="mt-6 grid gap-2">
          <button type="button" className={buttonClass()} disabled={busy} onClick={submit}>{busy ? "Processing…" : `Pay ${price}`}</button>
          <button type="button" className="min-h-11 text-sm font-semibold underline underline-offset-4" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
        </div>
      </dialog>
    </div>
  );
}
