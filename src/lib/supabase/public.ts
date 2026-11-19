import { createClient } from "@supabase/supabase-js";

/** Anonymous, session-less client for public reads. Row Level Security limits it to published content. */
export function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
