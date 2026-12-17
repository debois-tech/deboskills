import { createServerClient } from "@supabase/ssr";
import { SESSION_COOKIE } from "@/lib/supabase/cookie";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps the session fresh on /admin, /account, /learn and /checkout and sends signed-out visitors to the login page. This is only the first gate: every admin page and
 * every server action checks the role again (lib/admin/auth.ts requireRole), and the database enforces it with Row Level Security.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next(); // not connected yet: the admin pages explain that themselves

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, { ...options, ...SESSION_COOKIE }));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const { pathname, search } = request.nextUrl;
    const next = pathname.startsWith("/checkout") ? "/cart" : /^\/(account|learn)\//.test(pathname) ? pathname + search : "";
    return NextResponse.redirect(new URL(next ? `/login?next=${encodeURIComponent(next)}` : "/login", request.url));
  }
  return response;
}

export const config = { matcher: ["/admin/:path*", "/account/:path*", "/learn/:path*", "/checkout/:path*"] };
