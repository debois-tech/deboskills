import { NextResponse } from "next/server";
import { supabaseConfigured } from "@/lib/data/mode";
import { serverClient } from "@/lib/supabase/server";

/** Where Supabase sends people back: the email confirmation link today, Google and GitHub later. /login then routes them by role. */
export async function GET(request: Request) {
  const url = new URL(request.url), code = url.searchParams.get("code");
  if (code && supabaseConfigured()) {
    const { error } = await (await serverClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/login", url));
  }
  return NextResponse.redirect(new URL("/login?error=link", url));
}
