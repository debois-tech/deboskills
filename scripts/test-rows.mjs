// Test rows live in the same database that becomes production, so they must be easy to find and remove.
//   node scripts/test-rows.mjs check   -> lists any test rows; exits 1 if there are some (the launch checklist runs this)
//   node scripts/test-rows.mjs clean   -> deletes them (rows, their Storage files, test auth users)
// Convention: every test row's label starts with "Sample:" (a program title, a lead name, an image's alt text ...), and test sign-ins use
// sample-*@example.test. Add one line to TARGETS per new table that gets labelled test rows. Needs the service-role key, so run it via
// `npm run db:test-rows -- check|clean` (loads .env.local).
import { createClient } from "@supabase/supabase-js";

const PREFIX = "Sample:";
// Foreign keys cascade or SET NULL, so the order does not matter. Each media row's Storage file is removed just before its row.
const TARGETS = [
  { table: "leads", column: "name" },
  { table: "programs", column: "title" },
  { table: "program_categories", column: "name" },
  { table: "certifications", column: "name" },
  { table: "certification_providers", column: "name" },
  // A test batch under a REAL program needs a code starting "Sample:" (batches under a "Sample:" program are removed with it).
  { table: "batches", column: "code" },
  { table: "internships", column: "title" },
  { table: "events", column: "title" },
  { table: "mentors", column: "name" },
  { table: "nav_items", column: "label" },
  { table: "pages", column: "title", id: "slug" },
  { table: "seo_overrides", column: "title", id: "path" },
  { table: "testimonials", column: "student_name" },
  { table: "student_projects", column: "title" },
  { table: "faqs", column: "question" },
  { table: "form_settings", column: "confirmation_message", id: "form_key" },
  { table: "event_registrations", column: "name" },
  { table: "internship_applications", column: "name", storage: { bucket: "resumes", pathColumn: "resume_path" } },
  { table: "applications", column: "name" },
  { table: "media_assets", column: "alt", storage: { bucket: "media", pathColumn: "path" } },
  { table: "activity_logs", column: "summary" },
];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) { console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local"); process.exit(2); }
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const mode = process.argv[2];
if (mode !== "check" && mode !== "clean") { console.error("Usage: db:test-rows -- check|clean"); process.exit(2); }

const isTestUser = (u) => /^sample-.*@example\.test$/i.test(u.email ?? "");
let found = 0;

const { data: userList, error: uerr } = await db.auth.admin.listUsers({ perPage: 1000 });
if (uerr) { console.error(`auth users: ${uerr.message}`); process.exit(2); }
const testUsers = userList.users.filter(isTestUser);
// Delete test users before the content tables: their profiles cascade to enrollments, and an enrollment on a test
// program or certification would otherwise block deleting that program or certification (ON DELETE RESTRICT).
if (mode === "clean") for (const u of testUsers) await db.auth.admin.deleteUser(u.id);

for (const t of TARGETS) {
  const idCol = t.id ?? "id"; // pages and seo_overrides are keyed by slug and path, not an id column
  const sel = t.storage ? `${idCol}, ${t.column}, ${t.storage.pathColumn}` : `${idCol}, ${t.column}`;
  const { data, error } = await db.from(t.table).select(sel).ilike(t.column, `${t.prefix ?? PREFIX}%`);
  if (error) { console.error(`${t.table}: ${error.message}`); process.exit(2); }
  found += data.length;
  console.log(`${t.table}: ${data.length} test row(s)`);
  if (mode === "clean" && data.length) {
    if (t.storage) await db.storage.from(t.storage.bucket).remove(data.map((r) => r[t.storage.pathColumn]));
    const del = await db.from(t.table).delete().in(idCol, data.map((r) => r[idCol]));
    if (del.error) { console.error(`${t.table}: delete failed: ${del.error.message}`); process.exit(2); }
  }
}

// Tables with no label column: test rows carry "Sample:" inside their JSON value (site settings, homepage live and draft).
for (const t of [
  { table: "site_settings", column: "value", id: "key" },
  { table: "homepage_sections", column: "content", id: "key" },
  { table: "homepage_drafts", column: "content", id: "key" },
]) {
  const { data, error } = await db.from(t.table).select(`${t.id}, ${t.column}`);
  if (error) { console.error(`${t.table}: ${error.message}`); process.exit(2); }
  const testRows = (data ?? []).filter((r) => JSON.stringify(r[t.column])?.includes(PREFIX));
  found += testRows.length;
  console.log(`${t.table}: ${testRows.length} test row(s)`);
  if (mode === "clean" && testRows.length) {
    const del = await db.from(t.table).delete().in(t.id, testRows.map((r) => r[t.id]));
    if (del.error) { console.error(`${t.table}: delete failed: ${del.error.message}`); process.exit(2); }
  }
}

found += testUsers.length;
console.log(`auth users: ${testUsers.length} test user(s)`);

if (mode === "clean") console.log("cleaned.");
else console.log(found ? `${found} test row(s) remain. Run clean before launch.` : "No test rows.");
process.exit(mode === "check" && found ? 1 : 0);
