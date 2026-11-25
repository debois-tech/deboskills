// Removes abandoned resume uploads: files in the private `resumes` bucket under uploads/ that are older than 24 hours and that no internship
// application points at (the applicant never finished the form, the application was refused, or an admin deleted the application).
// A one-time upload link lives 2 hours, so 24 hours is safe. A local tool like test-rows.mjs, run by hand or from a scheduler:
//   npm run db:clean-resumes            (dry run: lists what it would delete)
//   npm run db:clean-resumes -- --delete
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local"); process.exit(2); }
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const doDelete = process.argv.includes("--delete");
const MAX_AGE_MS = 24 * 3600 * 1000;
const NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

const { data: apps, error: aerr } = await db.from("internship_applications").select("resume_path").neq("resume_path", "");
if (aerr) { console.error(aerr.message); process.exit(2); }
const used = new Set((apps ?? []).map((a) => a.resume_path));

const stale = [];
for (let offset = 0; ; offset += 100) {
  const { data, error } = await db.storage.from("resumes").list("uploads", { limit: 100, offset, sortBy: { column: "created_at", order: "asc" } });
  if (error) { console.error(error.message); process.exit(2); }
  if (!data?.length) break;
  for (const o of data) {
    const path = `uploads/${o.name}`;
    if (NAME.test(o.name) && !used.has(path) && Date.now() - new Date(o.created_at).getTime() > MAX_AGE_MS) stale.push(path);
  }
  if (data.length < 100) break;
}

console.log(`${stale.length} unreferenced upload(s) older than 24 hours.`);
for (const p of stale) console.log(`  ${p}`);
if (doDelete && stale.length) {
  const { error } = await db.storage.from("resumes").remove(stale);
  if (error) { console.error(error.message); process.exit(2); }
  console.log("deleted.");
} else if (stale.length) console.log("Dry run. Add --delete to remove them.");
