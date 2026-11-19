import type { Metadata } from "next";

// The admin is private: never indexed, never cached, and the proxy sends signed-out visitors to the login page.
export const metadata: Metadata = { title: { default: "Admin", template: "%s | DeboSkills admin" }, robots: { index: false, follow: false, nocache: true } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-paper text-ink on-dark">{children}</div>;
}
