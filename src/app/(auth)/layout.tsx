import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ResetMe } from "@/components/bento/ResetMe";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper bg-[radial-gradient(70%_55%_at_50%_0%,rgba(74,174,94,0.13),transparent_70%)] text-ink on-dark">
      <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-4 py-3 sm:py-5">
        <Link href="/" className="mb-2 inline-flex sm:mb-5 min-h-11 items-center"><Logo /><span className="sr-only">, home</span></Link>
        <ResetMe />
        {children}
      </main>
    </div>
  );
}
