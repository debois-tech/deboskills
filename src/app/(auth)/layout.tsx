import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper text-ink on-dark">
      <main id="main" className="container-x flex min-h-dvh max-w-md flex-col justify-center py-16">
        <Link href="/" className="mb-8 inline-flex min-h-11 items-center self-start"><Logo /><span className="sr-only">, home</span></Link>
        {children}
      </main>
    </div>
  );
}
