import type { Metadata } from "next";
import { ResetMe } from "@/components/bento/ResetMe";
import { Shell } from "@/components/student/Shell";
import { getStudent, getTickets } from "@/components/student/data";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The signed-in area: its own frame, no marketing header or footer. Every page checks the session again (a layout does not re-run on client navigation). */
export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getStudent();
  // The dot on the bell is decoration: if tickets cannot be read, the frame still renders and the page shows the error.
  const coming = await getTickets().then((t) => t.filter((x) => x.upcoming).length, () => 0);
  return <Shell admin={user.role === "admin"} coming={coming}><ResetMe />{children}</Shell>;
}
