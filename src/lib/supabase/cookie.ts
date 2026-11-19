/**
 * The browser never talks to Supabase (all auth runs on the server), so the session cookie can be hidden from page scripts.
 * Shared by the server client and the proxy so both write the cookie the same way.
 */
export const SESSION_COOKIE = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
