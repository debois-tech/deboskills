// A lesson is a video OR a booklet. This moves the old course-level booklet of every "Sample:" program into its own booklet lesson.
//   node scripts/split-sample-booklets.mjs           -> DRY RUN: prints what would change, writes nothing
//   node scripts/split-sample-booklets.mjs --apply   -> writes it (program_content.lessons + booklet, programs.lesson_titles)
// Safe to re-run: the course booklet is emptied LAST, so "booklet empty" means everything else was written. A half-applied run (lesson_titles written,
// program_content not) is finished by the next run (lessons + booklet go in one update); a program whose booklet is empty but whose lesson_titles lack the booklet lesson is repaired.
// Only programs whose title starts with "Sample:" are touched (same test-data convention as scripts/test-rows.mjs).
// Needs the service-role key from .env.local (loaded below), so it can run with plain `node`.
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { legacyBookletTitle, splitLegacyBooklet } from "../src/lib/lessons.ts"; // plain Node (22+) strips the types; lessons.ts has no imports

try { process.loadEnvFile(".env.local"); } catch { /* the variables may already be set in the shell */ }
const PREFIX = "Sample:";
const apply = process.argv.includes("--apply");
if (process.argv.slice(2).some((a) => a !== "--apply")) { console.error("Usage: node scripts/split-sample-booklets.mjs [--apply]"); process.exit(2); }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) { console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local"); process.exit(2); }
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const die = (what, error) => { console.error(`${what}: ${error.message}`); process.exit(2); };

console.log(`Target: ${new URL(url).host}`);
console.log(apply ? "APPLY: writing changes.\n" : "DRY RUN: nothing is written. Add --apply to write.\n");
const found = await db.from("programs").select("id, title, lesson_titles").ilike("title", `${PREFIX}%`);
if (found.error) die("programs", found.error);
// ilike is case-insensitive; only the exact "Sample:" convention is touched.
const programs = { data: found.data.filter((p) => p.title.startsWith(PREFIX)) };
if (!programs.data.length) { console.log('No programs whose title starts with "Sample:".'); process.exit(0); }
const contents = await db.from("program_content").select("program_id, lessons, booklet").in("program_id", programs.data.map((p) => p.id));
if (contents.error) die("program_content", contents.error);
const byProgram = new Map(contents.data.map((c) => [c.program_id, c]));

let changed = 0;
for (const p of programs.data) {
  const c = byProgram.get(p.id);
  if (!c) { console.log(`- ${p.title}: no content row, skipped`); continue; }
  const lessons = Array.isArray(c.lessons) ? c.lessons : [];
  const r = splitLegacyBooklet({ lessons, booklet: c.booklet ?? "" }, p.title, randomUUID);
  const titles = r.lessons.map((l) => l.title);
  if (!r.changed) {
    // Booklet already empty. If a previous run died after the lessons were written but before lesson_titles, finish that now.
    const bt = legacyBookletTitle(p.title), have = Array.isArray(p.lesson_titles) ? p.lesson_titles : [];
    if (!(titles.includes(bt) && !have.includes(bt))) { console.log(`- ${p.title}: no course booklet (already converted or none), skipped`); continue; }
    changed++;
    console.log(`* ${p.title}\n    repair: lesson_titles is missing "${bt}"; setting it to the ${titles.length} lesson title(s)`);
    if (!apply) continue;
    const t = await db.from("programs").update({ lesson_titles: titles }).eq("id", p.id);
    if (t.error) die(`${p.title}: lesson_titles`, t.error);
    continue;
  }
  changed++;
  const size = (c.booklet ?? "").trim().length;
  console.log(`* ${p.title}`);
  console.log(`    before: ${lessons.length} lesson(s), course booklet ${size.toLocaleString("en-IN")} characters`);
  console.log(`    after:  ${r.lessons.length} lesson(s), course booklet 0 characters${r.added ? `; new booklet lesson "${r.added.title}"${r.added.section ? ` in section "${r.added.section}"` : ""}` : "; the same text was already a booklet lesson, only the old field is cleared"}`);
  if (!apply) continue;
  // Order matters: lesson_titles (the public page's list) first, program_content (lessons + booklet clear) last, so the cleared booklet is the "done" marker.
  const t = await db.from("programs").update({ lesson_titles: titles }).eq("id", p.id);
  if (t.error) die(`${p.title}: lesson_titles`, t.error);
  // Compare-and-set on the booklet text we read: if an admin saved in the meantime, nothing is written and the next run re-reads it.
  const up = await db.from("program_content").update({ lessons: r.lessons, booklet: r.booklet }).eq("program_id", p.id).eq("booklet", c.booklet).select("program_id");
  if (up.error) die(`${p.title}: program_content`, up.error);
  if (up.data.length !== 1) { console.log("    changed concurrently, skipped"); changed--; }
}
console.log(`\n${changed} of ${programs.data.length} sample program(s) ${apply ? "converted" : "would be converted"}.`);
