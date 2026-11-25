/** One place that decides where public data comes from. SAMPLE_DATA=1 is for local UI work only and is refused on the live deployment. */
export const SAMPLE = process.env.SAMPLE_DATA === "1";

if (SAMPLE && process.env.APP_ENV === "production") {
  throw new Error("SAMPLE_DATA=1 is not allowed when APP_ENV=production.");
}

export const supabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
