import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AFTER_AUTH, safeNext } from "@/lib/student/next";
import { supabaseConfigured } from "@/lib/data/mode";
import { serverClient } from "@/lib/supabase/server";

/** Where Supabase sends people back: the email confirmation link today, Google and GitHub later. /login then routes them by role. */
export async function GET(request: Request) {
  const url = new URL(request.url), code = url.searchParams.get("code");
  if (code && supabaseConfigured()) {
    const { error } = await (await serverClient()).auth.exchangeCodeForSession(code);
    if (!error) {
      const jar = await cookies(), next = safeNext(jar.get(AFTER_AUTH)?.value);
      jar.delete(AFTER_AUTH);
      return NextResponse.redirect(new URL(next ?? "/login", url));
    }
  }
  return NextResponse.redirect(new URL("/login?error=link", url));
}
