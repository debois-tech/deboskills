import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "../actions";
import { adminButtonQuiet } from "@/components/admin/ui";
import { requireRole, ROLES } from "@/lib/admin/auth";
import { supabaseConfigured } from "@/lib/data/mode";
import { serverClient } from "@/lib/supabase/server";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  if (!supabaseConfigured()) redirect("/login");
  const user = await requireRole(ROLES);
  const { data } = await (await serverClient()).from("profiles").select("phone").eq("id", user.userId).maybeSingle();
  const rows = [["Name", user.fullName], ["Email", user.email], ["Phone", data?.phone ?? ""]];
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">My account.</h1>
      <dl className="mt-8 divide-y divide-line border-y border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="py-3">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="mt-1 break-words font-semibold">{v || "Not added"}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <form action={signOut}><button type="submit" className={adminButtonQuiet}>Sign out</button></form>
        {user.role === "admin" && <Link href="/admin" className="text-sm font-semibold underline underline-offset-4">Open the admin</Link>}
      </div>
    </>
  );
}
